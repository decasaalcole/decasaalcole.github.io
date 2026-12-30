import { useEffect, useRef, useState } from 'react';

import * as maplibregl from 'maplibre-gl';
import type { ExpressionSpecification } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

import { moreInfo } from '../helpers/school.helper';
import { MAP_DATA_URL } from '../helpers/data.helper';
import { toOptions } from '../helpers/labels.helper';
import { formatMapPosition, parseMapPosition } from '../helpers/map.helper';
import type { Texts } from '../i18n/es';
import { type Language, useLanguage } from '../i18n/language';
import { SchoolProperties, SchoolRegimenType } from '../types/types';
import { addSchoolIcons, KIND_PATHS } from './mapIcons';

import 'maplibre-gl/dist/maplibre-gl.css';
import './Map.css';

// maplibre-gl v6 resolves its worker relative to its own module URL, which breaks once bundled
maplibregl.setWorkerUrl(maplibreWorkerUrl);

// Build the popup with DOM nodes so school data is always inserted as text, never as HTML
function buildPopupContent(schools: SchoolProperties[], t: Texts, language: Language): HTMLElement {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    return node;
  };

  const buildDetails = ({ kind, reg, muni }: SchoolProperties) => {
    const details = el('div', 'popup-details');
    details.append(el('p', '', `${t.kinds[kind]} · ${t.regimen[reg]}`), el('p', '', muni));
    return details;
  };

  // Shared by all the schools, so it stays in place when another one is opened
  const footer = el('div', 'popup-footer');
  const updateFooter = ({ id, deno, tel }: SchoolProperties) => {
    const moreInfoBtn = el('button', 'more-info', t.map.moreInfo);
    moreInfoBtn.setAttribute('aria-label', `${t.map.moreInfo}: ${deno}`);
    moreInfoBtn.addEventListener('click', () =>
      window.open(moreInfo(id, language), '_blank', 'noopener'),
    );
    footer.replaceChildren(moreInfoBtn);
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
    container.append(el('h3', '', schools[0].deno), buildDetails(schools[0]), footer);
    return container;
  }

  const list = el('div', 'popup-schools');
  schools.forEach((school, i) => {
    // With the same name, the browser keeps only one of them open
    const entry = el('details');
    entry.name = 'popup-school';
    entry.open = i === 0;
    const summary = el('summary', '', school.deno);
    summary.addEventListener('click', (e) => {
      // There is always one open, the one of the footer
      if (entry.open) e.preventDefault();
      else updateFooter(school);
    });
    entry.append(summary, buildDetails(school));
    list.append(entry);
  });
  container.append(el('p', 'popup-count', `${schools.length} ${t.results.many}`), list, footer);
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

// Below this zoom the schools of a city are too close, so they are plain dots
const ICONS_ZOOM = 13;
const LABELS_ZOOM = 14;

// Schools closer than this to the clicked one go in the same popup, in meters
const SAME_PLACE = 25;

// The schools under the pointer that are in the same place as the top one. The others can
// be opened by zooming in. The same school can come from several layers
function schoolsInSamePlace(features: maplibregl.MapGeoJSONFeature[]) {
  const points = features.flatMap(({ geometry, properties }) =>
    geometry.type === 'Point'
      ? {
          position: new maplibregl.LngLat(geometry.coordinates[0], geometry.coordinates[1]),
          properties: properties as SchoolProperties,
        }
      : [],
  );
  if (points.length === 0) return undefined;

  const { position } = points[0];
  const schools = points
    .filter((point) => position.distanceTo(point.position) <= SAME_PLACE)
    .map(({ properties }) => properties)
    .filter(({ id }, i, all) => all.findIndex((school) => school.id === id) === i);
  return { position, schools };
}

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
        'text-size': ['interpolate', ['linear'], ['zoom'], LABELS_ZOOM, 11, 17, 14],
        'text-max-width': 9,
        'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
        // Enough to clear the icon at any zoom, or the label would collide with it and be hidden
        'text-radial-offset': 1.5,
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
        'icon-image': ['concat', ['get', 'reg'], '-', ['get', 'kind']],
        'icon-size': ['interpolate', ['linear'], ['zoom'], ICONS_ZOOM, 0.65, 16, 1],
        'icon-allow-overlap': true,
        // Keep the order of the data, with the public schools on top
        'symbol-z-order': 'source',
      },
    });
}

export function Map() {
  const { language, t } = useLanguage();
  const mapContainer = useRef<HTMLDivElement>(null);
  const popup = useRef<maplibregl.Popup>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [showsIcons, setShowsIcons] = useState(false);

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

    const position = parseMapPosition(window.location.hash) ?? DEFAULT_POSITION;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center: [position.lng, position.lat],
      zoom: position.zoom,
    });

    // When ready, load the schools data
    map.on('load', () => addSchoolLayers(map));

    const updateLegend = () => setShowsIcons(map.getZoom() >= ICONS_ZOOM);
    updateLegend();
    map.on('zoom', updateLegend);

    // Without the router, so that moving the map does not render the page again
    map.on('moveend', () => {
      const hash = formatMapPosition({ zoom: map.getZoom(), ...map.getCenter() });
      window.history.replaceState(window.history.state, '', hash);
    });

    // Another position written in the address bar, or the back button
    const goToPosition = () => {
      const position = parseMapPosition(window.location.hash);
      if (position) map.jumpTo({ center: [position.lng, position.lat], zoom: position.zoom });
    };
    window.addEventListener('hashchange', goToPosition);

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
      const place = schoolsInSamePlace(e.features ?? []);
      if (!place) return;

      const { t, language } = texts.current;
      popup.current = new maplibregl.Popup({ maxWidth: '280px', focusAfterOpen: false })
        .setLngLat(place.position)
        .setDOMContent(buildPopupContent(place.schools, t, language))
        .addTo(map);
      // MapLibre would also scroll the map to the focused element, out of its place
      popup.current
        .getElement()
        .querySelector<HTMLElement>('summary, button')
        ?.focus({ preventScroll: true });
      showWholePopup(map, popup.current);
    });

    return () => {
      window.removeEventListener('hashchange', goToPosition);
      map.remove();
    };
  }, []);

  return (
    <div className="map-wrap">
      <h1 className="visually-hidden">{t.map.title}</h1>
      <div ref={mapContainer} className="map" />
      <div className="map-legend">
        <ul aria-label={t.map.legend}>
          {toOptions(t.regimen).map(({ value, label }) => (
            <li key={value} data-regimen={value}>
              {label}
            </li>
          ))}
        </ul>
        {showsIcons && (
          <details open={window.innerWidth >= 700}>
            <summary>{t.map.kinds}</summary>
            <ul>
              {toOptions(t.kinds).map(({ value, label }) => (
                <li key={value}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={KIND_PATHS[value]} fillRule="evenodd" />
                  </svg>
                  {label}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {hasFailed && (
        <p className="map-error" role="alert">
          {t.load.failed}
        </p>
      )}
    </div>
  );
}
