import type { Map as MapLibreMap } from 'maplibre-gl';
import { SchoolKind, SchoolRegimenType } from '../types/types';

// Drawings of 24x24, filled with the "evenodd" rule
export const KIND_PATHS: Record<SchoolKind, string> = {
  // Bear
  [SchoolKind.Nursery]:
    'M12 5.5a8 7.7 0 0 1 3.2.6a3.4 3.4 0 1 1 4.2 4.6A8 7.7 0 1 1 4.6 10.7a3.4 3.4 0 1 1 4.2-4.6A8 7.7 0 0 1 12 5.5ZM9 11a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 1 0 9 11ZM15 11a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 1 0 15 11Z',
  // Pencil
  [SchoolKind.Primary]: 'M3 21l1.5-6L14 5.5l4.5 4.5L9 19.5ZM15.4 4.1L17.5 2l4.5 4.5-2.1 2.1Z',
  // Open book
  [SchoolKind.Secondary]:
    'M11.2 7C8.7 5.2 5.5 4.8 2 5v13c3.5-.2 6.7.2 9.2 2ZM12.8 7C15.3 5.2 18.5 4.8 22 5v13c-3.5-.2-6.7.2-9.2 2Z',
  // Building
  [SchoolKind.PrimaryAndSecondary]: 'M12 2.5l10 8h-2.5V21h-5v-6.5h-5V21h-5V10.5H2Z',
  // Gear
  [SchoolKind.Vocational]:
    'M10.1 5.3L10.1 2.2L13.9 2.2L13.9 5.3L15.5 5.9L17.6 3.7L20.3 6.4L18.1 8.5L18.7 10.1L21.8 10.1L21.8 13.9L18.7 13.9L18.1 15.5L20.3 17.6L17.6 20.3L15.5 18.1L13.9 18.7L13.9 21.8L10.1 21.8L10.1 18.7L8.5 18.1L6.4 20.3L3.7 17.6L5.9 15.5L5.3 13.9L2.2 13.9L2.2 10.1L5.3 10.1L5.9 8.5L3.7 6.4L6.4 3.7L8.5 5.9ZM12 8.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4Z',
  // Heart
  [SchoolKind.Special]:
    'M12 21C5.5 15.5 2 12.5 2 8.5C2 5.7 4.2 3.5 7 3.5c2 0 3.9 1 5 2.7c1.1-1.7 3-2.7 5-2.7c2.8 0 5 2.2 5 5C22 12.5 18.5 15.5 12 21Z',
  // Person
  [SchoolKind.Adults]:
    'M12 2.5a4.7 4.7 0 1 0 0 9.4a4.7 4.7 0 1 0 0-9.4ZM3 21.5c0-5 4-8 9-8s9 3 9 8Z',
  // Musical note
  [SchoolKind.Arts]: 'M8.5 5L20 2.5V16a3.5 3 0 1 1-2.5-2.9V7.600L11 9v9.5a3.5 3 0 1 1-2.5-2.9Z',
  // Three dots
  [SchoolKind.Other]:
    'M5 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5ZM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5ZM19 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5Z',
};

const SIZE = 28;

// One image for each kind and regimen, named "<reg>-<kind>": a disc with the color of
// the regimen and the drawing of the kind
export function addSchoolIcons(
  map: MapLibreMap,
  colors: Record<SchoolRegimenType, string>,
  background: string,
) {
  const pixelRatio = Math.max(2, Math.ceil(window.devicePixelRatio));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE * pixelRatio;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return;

  for (const [regimen, color] of Object.entries(colors)) {
    for (const [kind, path] of Object.entries(KIND_PATHS)) {
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, SIZE, SIZE);

      context.beginPath();
      context.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 1, 0, 2 * Math.PI);
      context.fillStyle = color;
      context.fill();
      context.lineWidth = 1.5;
      context.strokeStyle = background;
      context.stroke();

      const drawingSize = 16;
      const margin = (SIZE - drawingSize) / 2;
      context.translate(margin, margin);
      context.scale(drawingSize / 24, drawingSize / 24);
      context.fillStyle = background;
      context.fill(new Path2D(path), 'evenodd');

      const image = context.getImageData(0, 0, canvas.width, canvas.height);
      map.addImage(`${regimen}-${kind}`, image, { pixelRatio });
    }
  }
}
