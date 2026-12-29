import { useEffect, useRef } from 'react';

import * as maplibregl from 'maplibre-gl';
import type { ExpressionSpecification } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { FeatureCollection, Point } from 'geojson';

import { moreInfo } from '../helpers/school.helper';
import { rawRegimenLabel, toOptions, toReadableName } from '../helpers/labels.helper';
import type { Texts } from '../i18n/es';
import { type Language, useLanguage } from '../i18n/language';
import { RawSchoolRegimenType, School, SchoolProperties } from '../types/types';
import schools from '../assets/data/schools.json';

import 'maplibre-gl/dist/maplibre-gl.css';
import './Map.css';

// maplibre-gl v6 resolves its worker relative to its own module URL, which breaks once bundled
maplibregl.setWorkerUrl(maplibreWorkerUrl);

// Build the popup with DOM nodes so school data is always inserted as text, never as HTML
function buildPopupContent(
  properties: SchoolProperties,
  t: Texts,
  language: Language,
): HTMLElement {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const item = (label: string, value: Node | string) => {
    const li = el('li');
    li.append(el('strong', `${label}:`), ' ', value);
    return li;
  };

  const tel = properties.tel ?? '';
  const telLink = el('a', tel);
  telLink.href = `tel:${tel}`;

  const moreInfoBtn = el('button', t.map.moreInfo);
  moreInfoBtn.className = 'more-info';
  moreInfoBtn.addEventListener('click', () =>
    window.open(moreInfo(properties.id, language), '_blank', 'noopener'),
  );

  const list = el('ul');
  list.append(
    item(t.map.town, properties.muni),
    item(t.map.regimen, rawRegimenLabel(t, properties.reg)),
    item(t.map.phone, telLink),
  );

  const container = el('div');
  container.append(el('h3', properties.deno), list, moreInfoBtn);
  return container;
}

// Same colors as the school list and the legend, which come from index.css
function regimenColors(): ExpressionSpecification {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(name).trim();
  return [
    'match',
    ['get', 'reg'],
    RawSchoolRegimenType.PrivateConc,
    color('--color-conc'),
    RawSchoolRegimenType.Private,
    color('--color-priv'),
    color('--color-pub'),
  ];
}

const lng = -0.3;
const lat = 39.44;
const zoom = 7;

export function Map() {
  const { language, t } = useLanguage();
  const mapContainer = useRef<HTMLDivElement>(null);
  const popup = useRef<maplibregl.Popup>(null);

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

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center: [lng, lat],
      zoom: zoom,
      attributionControl: {
        customAttribution:
          '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors | Tiles by <a href="https://maps.black" target="_blank">maps.black</a>',
      },
    });

    // When ready, load the schools data
    map.on('load', () => {
      const schoolsData: FeatureCollection<
        Point,
        {
          id: string;
          cp: string;
          reg: string;
          deno: string;
          muni: string;
          tel?: string;
        }
      > = {
        type: 'FeatureCollection',
        features: (schools as unknown as School[]).map((school) => ({
          type: 'Feature',
          properties: {
            id: school.codigo,
            cp: school.cp,
            reg: school.reg,
            deno: toReadableName(school.denGenEs),
            muni: toReadableName(school.muni),
            tel: school.tel,
          },
          geometry: {
            type: 'Point',
            coordinates: [Number(school.long), Number(school.lat)],
          },
        })),
      };

      // Sort so public schools render last (on top)
      const regimenOrder: Partial<Record<RawSchoolRegimenType, number>> = {
        [RawSchoolRegimenType.Private]: 0,
        [RawSchoolRegimenType.PrivateConc]: 1,
        [RawSchoolRegimenType.Public]: 2,
      };
      schoolsData.features.sort(
        (a, b) =>
          (regimenOrder[a.properties.reg as RawSchoolRegimenType] ?? 3) -
          (regimenOrder[b.properties.reg as RawSchoolRegimenType] ?? 3),
      );

      map
        .addSource('schools', {
          type: 'geojson',
          data: schoolsData,
        })
        .addLayer({
          id: 'schools',
          type: 'circle',
          source: 'schools',
          paint: {
            'circle-opacity': 0.85,
            'circle-color': regimenColors(),
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3, 15, 10],
          },
        });
    });

    // Change cursor to pointer when over a school
    map.on('mouseenter', 'schools', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    // Change cursor back to default when not over a school
    map.on('mouseleave', 'schools', () => {
      map.getCanvas().style.cursor = '';
    });

    // Add a popup on click
    map.on('click', 'schools', (e) => {
      if (
        e.features &&
        e.features.length > 0 &&
        e.features[0].geometry &&
        e.features[0].geometry.type === 'Point'
      ) {
        const [lng, lat] = e.features[0].geometry.coordinates;
        const coordinates: [number, number] = [lng, lat];
        const properties = e.features[0].properties as SchoolProperties;

        // Create a popup
        const { t, language } = texts.current;
        popup.current = new maplibregl.Popup()
          .setLngLat(coordinates)
          .setDOMContent(buildPopupContent(properties, t, language))
          .addTo(map);
      }
    });

    return () => map.remove();
  }, []);

  return (
    <div className="map-wrap">
      <h1 className="visually-hidden">{t.map.title}</h1>
      <div ref={mapContainer} className="map" />
      <ul className="map-legend" aria-label={t.map.legend}>
        {toOptions(t.regimen).map(({ value, label }) => (
          <li key={value} data-regimen={value}>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
