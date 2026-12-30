import { expect, it } from 'vitest';
import { SchoolKind, SchoolRegimenType } from '../types/types.ts';
import {
  formatMapHash,
  matchesFilters,
  NO_FILTERS,
  parseMapHash,
  schoolMapRoute,
} from './map.helper.ts';

it('writes a position that can be read again', () => {
  const hash = formatMapHash({ zoom: 14.256, lat: 39.4699014, lng: -0.3762881 }, NO_FILTERS);
  expect(hash).toBe('#/mapa?pos=14.26/39.4699/-0.37629');
  expect(parseMapHash(hash)).toEqual({
    position: { zoom: 14.26, lat: 39.4699, lng: -0.37629 },
    filters: NO_FILTERS,
  });
});

it('writes the filters that can be read again', () => {
  const filters = {
    regimens: [SchoolRegimenType.Public],
    kinds: [SchoolKind.Nursery, SchoolKind.Primary],
  };
  const hash = formatMapHash({ zoom: 8, lat: 39, lng: 0 }, filters);
  expect(hash).toBe('#/mapa?pos=8/39/0&reg=PUB&nivel=EI1,PRI');
  expect(parseMapHash(hash)?.filters).toEqual(filters);
});

it('ignores wrong positions and unknown filters', () => {
  const wrong = ['14/39', '14//0', 'a/39/0', '14/95/0', '40/39/0'];
  expect(wrong.filter((pos) => parseMapHash(`#/mapa?pos=${pos}`)?.position)).toEqual([]);
  expect(parseMapHash('#/mapa?reg=X&nivel=PRI,Y')).toEqual({
    filters: { regimens: [], kinds: [SchoolKind.Primary] },
  });
});

it('ignores other routes', () => {
  expect(['', '#/', '#/?pos=14/39/0'].filter((hash) => parseMapHash(hash))).toEqual([]);
});

it('needs one of the chosen regimens and one of the chosen kinds', () => {
  const school = { reg: SchoolRegimenType.Public, kinds: 'EI2-PRI' };
  const matches = (regimens: SchoolRegimenType[], kinds: SchoolKind[]) =>
    matchesFilters(school, { regimens, kinds });

  expect(matches([], [])).toBe(true);
  expect(matches([SchoolRegimenType.Public], [SchoolKind.Primary, SchoolKind.Arts])).toBe(true);
  expect(matches([SchoolRegimenType.Private], [SchoolKind.Primary])).toBe(false);
  expect(matches([], [SchoolKind.Nursery])).toBe(false);
});

it('gives the route of the map centered on a school, if its place is known', () => {
  const codigo = '03000047';
  const route = schoolMapRoute({ codigo, lat: '38.438389', long: '-0.635608' });
  expect(route).toBe('/mapa?pos=17/38.43839/-0.63561&centro=03000047');
  expect(parseMapHash(`#${route}`)?.school).toBe(codigo);
  expect(schoolMapRoute({ codigo, lat: '0', long: '0' })).toBeUndefined();
});

it('writes the open school in the shared address', () => {
  const hash = formatMapHash({ zoom: 16, lat: 39, lng: 0 }, NO_FILTERS, '03000047');
  expect(parseMapHash(hash)).toMatchObject({ school: '03000047', position: { zoom: 16 } });
});
