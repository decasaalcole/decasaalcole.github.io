import { expect, it } from 'vitest';
import { formatMapPosition, parseMapPosition } from './map.helper.ts';

it('writes a position that can be read again', () => {
  const hash = formatMapPosition({ zoom: 14.256, lat: 39.4699014, lng: -0.3762881 });
  expect(hash).toBe('#/mapa?pos=14.26/39.4699/-0.37629');
  expect(parseMapPosition(hash)).toEqual({ zoom: 14.26, lat: 39.4699, lng: -0.37629 });
});

it('ignores other routes and wrong positions', () => {
  const wrong = [
    '',
    '#/mapa',
    '#/?pos=14/39/0',
    '#/mapa?pos=14/39',
    '#/mapa?pos=14//0',
    '#/mapa?pos=a/39/0',
    '#/mapa?pos=14/95/0',
    '#/mapa?pos=40/39/0',
  ];
  expect(wrong.filter((hash) => parseMapPosition(hash))).toEqual([]);
});
