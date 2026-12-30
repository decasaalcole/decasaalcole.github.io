import { useCallback, useEffect, useRef, useState } from 'react';

import type { Feature, Point } from 'geojson';
import * as maplibregl from 'maplibre-gl';
import type { ExpressionSpecification } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

import { directionsUrl, moreInfo } from '../helpers/school.helper';
import { MAP_DATA_URL } from '../helpers/data.helper';
import { toOptions } from '../helpers/labels.helper';
import {
  formatMapHash,
  type MapFilters,
  matchesFilters,
  NO_FILTERS,
  parseMapHash,
} from '../helpers/map.helper';
import type { Texts } from '../i18n/es';
import { type Language, useLanguage } from '../i18n/language';
import { SchoolKind, SchoolProperties, SchoolRegimenType } from '../types/types';
import { shareControl, shareLink, type ShareResult } from './mapShare';
import { addSchoolIcons, KIND_PATHS, MAX_ICON_SCALE } from './mapIcons';

import 'maplibre-gl/dist/maplibre-gl.css';
import './Map.css';

// maplibre-gl v6 resolves its worker relative to its own module URL, which breaks once bundled
maplibregl.setWorkerUrl(maplibreWorkerUrl);

type SchoolFeature = Feature<Point, SchoolProperties>;

// Build the popup with DOM nodes so school data is always inserted as text, never as HTML.
// The first school is the one shown open
function buildPopupContent(
  schools: SchoolFeature[],
  t: Texts,
  language: Language,
  onOpen: (id: string) => void,
): HTMLElement {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    return node;
  };

  const buildDetails = ({ kinds, reg, muni }: SchoolProperties) => {
    const kindNames = kinds.split('-').map((kind) => t.kinds[kind as SchoolKind]);
    const details = el('div', 'popup-details');
    details.append(el('p', '', kindNames.join(' · ')), el('p', '', `${t.regimen[reg]} · ${muni}`));
    return details;
  };

  // Shared by all the schools, so it stays in place when another one is opened
  const footer = el('div', 'popup-footer');
  const updateFooter = ({ geometry, properties: { id, deno, tel } }: SchoolFeature) => {
    onOpen(id);
    const moreInfoBtn = el('button', 'popup-action', t.map.moreInfo);
    moreInfoBtn.setAttribute('aria-label', `${t.map.moreInfo}: ${deno}`);
    moreInfoBtn.addEventListener('click', () =>
      window.open(moreInfo(id, language), '_blank', 'noopener'),
    );
    const [lng, lat] = geometry.coordinates;
    const directionsLink = el('a', 'popup-action', t.school.directions);
    directionsLink.href = directionsUrl(lat, lng);
    directionsLink.target = '_blank';
    directionsLink.rel = 'noopener';
    directionsLink.setAttribute('aria-label', `${t.school.directions}: ${deno}`);
    footer.replaceChildren(moreInfoBtn, directionsLink);
    if (tel) {
      const telLink = el('a', '', tel);
      telLink.href = `tel:${tel}`;
      telLink.setAttribute('aria-label', `${t.map.phone}: ${tel}`);
      footer.append(telLink);
    }
  };
  updateFooter(schools[0]);

  const container = el('div');
  if (schools.length === 1) {
    const { properties } = schools[0];
    container.append(el('h3', '', properties.deno), buildDetails(properties), footer);
    return container;
  }

  const list = el('div', 'popup-schools');
  schools.forEach((school, i) => {
    // With the same name, the browser keeps only one of them open
    const entry = el('details');
    entry.name = 'popup-school';
    entry.open = i === 0;
    const summary = el('summary', '', school.properties.deno);
    summary.addEventListener('click', (e) => {
      // There is always one open, the one of the footer
      if (entry.open) e.preventDefault();
      else updateFooter(school);
    });
    entry.append(summary, buildDetails(school.properties));
    list.append(entry);
  });
  container.append(
    el('p', 'popup-count', `${schools.length} ${t.results.many}. ${t.map.openHint}`),
    list,
    footer,
  );
  return container;
}

function readColors() {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(name).trim();
  return {
    regimen: {
      [SchoolRegimenType.Public]: color('--color-pub'),
      [SchoolRegimenType.PrivateConc]: color('--color-conc'),
      [SchoolRegimenType.Private]: color('--color-priv'),
    },
    surface: color('--surface'),
    ink: color('--ink'),
  };
}

const byRegimen = <T extends string | number>(
  values: Record<SchoolRegimenType, T>,
): ExpressionSpecification => [
  'match',
  ['get', 'reg'],
  SchoolRegimenType.PrivateConc,
  values[SchoolRegimenType.PrivateConc],
  SchoolRegimenType.Private,
  values[SchoolRegimenType.Private],
  values[SchoolRegimenType.Public],
];

const DEFAULT_POSITION = { zoom: 7, lat: 39.44, lng: -0.3 };

// The Valencian Community
const REGION = new maplibregl.LngLatBounds([-1.6, 37.7], [0.75, 40.9]);
// Much wider than the region: with less room, the map of a wide screen could not zoom out
// enough to show it whole
const MAX_BOUNDS: maplibregl.LngLatBoundsLike = [-7.5, 36.3, 7, 42.3];
const MIN_ZOOM = 6;

// Below this zoom the schools of a city are too close, so they are plain dots
const ICONS_ZOOM = 14;
const LABELS_ZOOM = 15;

// Schools closer than this to the opened one go in the same popup, in meters
const SAME_PLACE = 25;

const positionOf = ({ geometry }: SchoolFeature) =>
  new maplibregl.LngLat(geometry.coordinates[0], geometry.coordinates[1]);

function applyFilters(map: maplibregl.Map, { regimens, kinds }: MapFilters) {
  const filter: ExpressionSpecification = ['all'];
  if (regimens.length > 0) filter.push(['in', ['get', 'reg'], ['literal', regimens]]);
  // "kinds" is a text, so this looks for the code inside it
  if (kinds.length > 0) {
    filter.push(['any', ...kinds.map((kind) => ['in', kind, ['get', 'kinds']])] as never);
  }
  for (const layer of SCHOOL_LAYERS) map.setFilter(layer, filter);
}

const toggle = <T,>(values: T[], value: T) =>
  values.includes(value) ? values.filter((v) => v !== value) : [...values, value];

// Moves the map when the popup does not fit in it
function showWholePopup(map: maplibregl.Map, popup: maplibregl.Popup) {
  const margin = 10;
  const credits = 45; // they are at the bottom, above the popup
  const box = popup.getElement().getBoundingClientRect();
  const frame = map.getContainer().getBoundingClientRect();
  const overflow = (start: number, end: number, frameStart: number, frameEnd: number) =>
    Math.min(0, start - frameStart - margin) || Math.max(0, end - frameEnd + margin);

  const x = overflow(box.left, box.right, frame.left, frame.right);
  const y = overflow(box.top, box.bottom, frame.top, frame.bottom - credits);
  if (x || y) map.panBy([x, y]);
}

const SCHOOL_LAYERS = ['schools', 'schools-icons', 'schools-labels'];

function addSchoolLayers(map: maplibregl.Map) {
  const colors = readColors();
  addSchoolIcons(map, colors.regimen, colors.surface);

  map
    .addSource('schools', { type: 'geojson', data: MAP_DATA_URL })
    .addLayer({
      id: 'schools',
      type: 'circle',
      source: 'schools',
      maxzoom: ICONS_ZOOM,
      paint: {
        'circle-opacity': 0.85,
        'circle-color': byRegimen(colors.regimen),
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3, ICONS_ZOOM, 8],
      },
    })
    // Below the icons, which take their place first: a label never covers an icon
    .addLayer({
      id: 'schools-labels',
      type: 'symbol',
      source: 'schools',
      minzoom: LABELS_ZOOM,
      layout: {
        'text-field': ['get', 'label'],
        'text-font': ['Noto Sans Regular'],
        'text-size': ['interpolate', ['linear'], ['zoom'], LABELS_ZOOM, 12, 18, 16],
        'text-max-width': 9,
        'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
        // Enough to clear the icon at any zoom, or the label would collide with it and be hidden
        'text-radial-offset': 1.8,
        'text-justify': 'auto',
        // When there is no room for all, public schools go first
        'symbol-sort-key': byRegimen({
          [SchoolRegimenType.Public]: 0,
          [SchoolRegimenType.PrivateConc]: 1,
          [SchoolRegimenType.Private]: 2,
        }),
      },
      paint: {
        'text-color': colors.ink,
        'text-halo-color': colors.surface,
        'text-halo-width': 1.5,
      },
    })
    .addLayer({
      id: 'schools-icons',
      type: 'symbol',
      source: 'schools',
      minzoom: ICONS_ZOOM,
      layout: {
        'icon-image': ['concat', ['get', 'reg'], '-', ['get', 'kinds']],
        'icon-size': ['interpolate', ['linear'], ['zoom'], ICONS_ZOOM, 0.75, 18, MAX_ICON_SCALE],
        'icon-allow-overlap': true,
        'icon-padding': 0,
        // Keep the order of the data, with the public schools on top
        'symbol-z-order': 'source',
      },
    });
}

type LocationProblem = keyof Texts['map']['locationProblem'];

// The control of MapLibre only shows that it is waiting when it follows the user, and a
// position can take several seconds, so this adds the same style to its button
function addLocationControl(
  map: maplibregl.Map,
  onChange: (problem: LocationProblem | null) => void,
) {
  const control = new maplibregl.GeolocateControl({
    positionOptions: {
      // The position of the network is enough for this zoom, and much faster than the GPS
      enableHighAccuracy: false,
      maximumAge: 5 * 60 * 1000,
      timeout: 10 * 1000,
    },
    // Without a duration, the flight from another city takes several seconds
    fitBoundsOptions: { maxZoom: 15, duration: 1500 },
    showAccuracyCircle: false,
  });
  map.addControl(control, 'top-right');

  const setWaiting = (button: Element | null | undefined, isWaiting: boolean) => {
    button?.classList.toggle('maplibregl-ctrl-geolocate-waiting', isWaiting);
    button?.classList.toggle('maplibregl-ctrl-geolocate-active', isWaiting);
    button?.setAttribute('aria-busy', String(isWaiting));
  };
  const selector = '.maplibregl-ctrl-geolocate';
  const finish = (problem: LocationProblem | null) => {
    setWaiting(map.getContainer().querySelector(selector), false);
    onChange(problem);
  };

  // The button is created later, so this listens on the map
  map.getContainer().addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest(selector) : null;
    if (!button) return;
    onChange(null);
    setWaiting(button, true);
  });
  control.on('geolocate', ({ coords }) =>
    finish(REGION.contains([coords.longitude, coords.latitude]) ? null : 'outside'),
  );
  control.on('outofmaxbounds', () => finish('outside'));
  control.on('error', ({ code }) =>
    finish(code === GeolocationPositionError.PERMISSION_DENIED ? 'denied' : 'unavailable'),
  );
}

// Without the router, so that moving the map does not render the page again
function updateAddress(map: maplibregl.Map, filters: MapFilters) {
  const hash = formatMapHash({ zoom: map.getZoom(), ...map.getCenter() }, filters);
  window.history.replaceState(window.history.state, '', hash);
}

export function Map() {
  const { language, t } = useLanguage();
  const mapContainer = useRef<HTMLDivElement>(null);
  const popup = useRef<maplibregl.Popup>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [shareResult, setShareResult] = useState<ShareResult | null>(null);
  useEffect(() => {
    if (!shareResult) return;
    const timeout = setTimeout(() => setShareResult(null), 4000);
    return () => clearTimeout(timeout);
  }, [shareResult]);
  const [locationProblem, setLocationProblem] = useState<LocationProblem | null>(null);
  // null until the data loads
  const [schools, setSchools] = useState<SchoolProperties[] | null>(null);
  const [isWide] = useState(() => window.innerWidth >= 700);

  const mapRef = useRef<maplibregl.Map>(null);
  const [filters, setFilters] = useState(
    () => parseMapHash(window.location.hash)?.filters ?? NO_FILTERS,
  );
  // The same filters, for the events of the map
  const currentFilters = useRef(filters);

  const changeFilters = useCallback((newFilters: MapFilters) => {
    currentFilters.current = newFilters;
    setFilters(newFilters);
    popup.current?.remove();
    // Before the map loads there are no layers: they take the filters when they are added
    if (mapRef.current?.getLayer(SCHOOL_LAYERS[0])) applyFilters(mapRef.current, newFilters);
  }, []);

  // The map is created once, so its click handler reads the current language from here
  const texts = useRef({ t, language });
  useEffect(() => {
    texts.current = { t, language };
    popup.current?.remove();
  }, [t, language]);

  useEffect(() => {
    if (!mapContainer.current) return; // wait until ref is set

    // The map follows the light or dark theme of the browser
    const mapStyleTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'fiord'
      : 'positron';

    const mapStyle = `https://tiles.openfreemap.org/styles/${mapStyleTheme}`;

    const arrival = parseMapHash(window.location.hash);
    const position = arrival?.position ?? DEFAULT_POSITION;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center: [position.lng, position.lat],
      zoom: position.zoom,
      locale: texts.current.t.map.controls,
      maxBounds: MAX_BOUNDS,
      minZoom: MIN_ZOOM,
      // Always flat and with the north on top: it is easy to turn the map by accident
      dragRotate: false,
      touchPitch: false,
      maxPitch: 0,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    addLocationControl(map, setLocationProblem);

    let openId: string | undefined; // the school open in the popup
    const share = async () => {
      setShareResult(null);
      const school = popup.current?.isOpen() ? openId : undefined;
      const position = { zoom: map.getZoom(), ...map.getCenter() };
      const url = new URL(window.location.href);
      url.hash = formatMapHash(position, currentFilters.current, school);
      setShareResult(await shareLink(url.href, document.title));
    };
    map.addControl(shareControl(texts.current.t.map.share, share), 'top-right');

    mapRef.current = map;

    let features: SchoolFeature[] = []; // empty until the data loads

    // Opens a school, along with the others in the same place that the filters show
    const openSchool = (id: string) => {
      const school = features.find(({ properties }) => properties.id === id);
      if (!school) return;

      const position = positionOf(school);
      const others = features.filter(
        (other) =>
          other !== school &&
          matchesFilters(other.properties, currentFilters.current) &&
          position.distanceTo(positionOf(other)) <= SAME_PLACE,
      );

      const { t, language } = texts.current;
      popup.current?.remove();
      popup.current = new maplibregl.Popup({ maxWidth: '320px', focusAfterOpen: false })
        .setLngLat(position)
        .setDOMContent(
          buildPopupContent([school, ...others], t, language, (openedId) => {
            openId = openedId;
          }),
        )
        .addTo(map);
      // MapLibre would also scroll the map to the focused element, out of its place
      popup.current
        .getElement()
        .querySelector<HTMLElement>('summary, button')
        ?.focus({ preventScroll: true });
      showWholePopup(map, popup.current);
    };

    // When ready, load the schools data

    map.on('load', () => {
      addSchoolLayers(map);
      applyFilters(map, currentFilters.current);

      map
        .getSource<maplibregl.GeoJSONSource>('schools')
        ?.getData()
        .then((data) => {
          if (mapRef.current !== map || data.type !== 'FeatureCollection') return;
          features = data.features as SchoolFeature[];
          setSchools(features.map(({ properties }) => properties));
          if (arrival?.school) openSchool(arrival.school);
        });
    });

    map.on('moveend', () => updateAddress(map, currentFilters.current));

    // Another address written by hand, or the back button
    const readAddress = () => {
      const state = parseMapHash(window.location.hash);
      if (!state) return;
      changeFilters(state.filters);
      const { position, school } = state;
      if (position) map.jumpTo({ center: [position.lng, position.lat], zoom: position.zoom });
      if (school) openSchool(school);
    };
    window.addEventListener('hashchange', readAddress);

    map.on('error', (e) => {
      if ('sourceId' in e && e.sourceId === 'schools') setHasFailed(true);
    });

    // Change cursor to pointer when over a school
    map.on('mouseenter', SCHOOL_LAYERS, () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    // Change cursor back to default when not over a school
    map.on('mouseleave', SCHOOL_LAYERS, () => {
      map.getCanvas().style.cursor = '';
    });

    // Add a popup on click
    map.on('click', SCHOOL_LAYERS, (e) => {
      const school = e.features?.[0]?.properties as SchoolProperties | undefined;
      if (school) openSchool(school.id);
    });

    return () => {
      window.removeEventListener('hashchange', readAddress);
      mapRef.current = null;
      map.remove();
    };
  }, [changeFilters]);

  const filterBy = (newFilters: MapFilters) => {
    changeFilters(newFilters);
    if (mapRef.current) updateAddress(mapRef.current, newFilters);
  };
  const { regimens, kinds } = filters;
  const activeFilters = regimens.length + kinds.length;
  const total = schools?.filter((school) => matchesFilters(school, filters)).length;

  return (
    <div className="map-wrap">
      <h1 className="visually-hidden">{t.map.title}</h1>
      <div ref={mapContainer} className="map" />
      {/* On phones it starts closed, as it would cover most of the map */}
      <details className="map-legend" open={isWide}>
        <summary className="map-legend__title">
          <h2>
            {t.map.filter}
            {activeFilters > 0 && ` (${activeFilters})`}
          </h2>
          {/* Not an <output>: a click on it would not open the legend */}
          <span className="map-legend__total" role="status">
            {total !== undefined &&
              `${total.toLocaleString(t.locale)} ${total === 1 ? t.results.one : t.results.many}`}
          </span>
        </summary>
        <ul aria-label={t.map.legend}>
          {toOptions(t.regimen).map(({ value, label }) => (
            <li key={value}>
              <label>
                <input
                  type="checkbox"
                  checked={regimens.includes(value)}
                  onChange={() => filterBy({ kinds, regimens: toggle(regimens, value) })}
                />
                <span className="map-legend__color" data-regimen={value} />
                {label}
              </label>
            </li>
          ))}
        </ul>
        <details open={isWide}>
          <summary>{t.map.kinds}</summary>
          <ul aria-label={t.map.kinds}>
            {toOptions(t.kinds).map(({ value, label }) => (
              <li key={value}>
                <label>
                  <input
                    type="checkbox"
                    checked={kinds.includes(value)}
                    onChange={() => filterBy({ regimens, kinds: toggle(kinds, value) })}
                  />
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={KIND_PATHS[value]} fillRule="evenodd" />
                  </svg>
                  {label}
                </label>
              </li>
            ))}
          </ul>
        </details>
        {activeFilters > 0 && (
          <button type="button" className="map-legend__all" onClick={() => filterBy(NO_FILTERS)}>
            {t.map.showAll}
          </button>
        )}
      </details>
      <output className="map-notice">{shareResult && t.map.shareResult[shareResult]}</output>
      {locationProblem && (
        <div className="map-error" role="alert">
          <p>{t.map.locationProblem[locationProblem]}</p>
          <button type="button" className="primary-btn" onClick={() => setLocationProblem(null)}>
            {t.map.close}
          </button>
        </div>
      )}
      {hasFailed && (
        <p className="map-error" role="alert">
          {t.load.failed}
        </p>
      )}
    </div>
  );
}
