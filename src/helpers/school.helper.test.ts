import { describe, expect, it } from 'vitest';
import {
  FilterType,
  Province,
  School,
  SchoolCenterType,
  SchoolDayType,
  SchoolEducationType,
  SchoolRegimenType,
} from '../types/types';
import {
  filterSchools,
  filterSchoolsByTimeOrDistance,
  getMaxDistance,
  getMaxTime,
  moreInfo,
  populateSchoolsByZipCodeWithTimeAndDist,
  sortSchoolsByTime,
} from './school.helper';

const createSchool = (changes: Partial<School>): School => ({
  codigo: '1',
  denGenEs: 'CEIP LA RAMBLA',
  dir: 'Calle MAYOR 1',
  cp: '46113',
  muni: 'MONCADA',
  tel: '',
  lat: '0',
  long: '0',
  horario: [],
  niveles: [],
  reduNiveles: [SchoolEducationType.Primaria],
  reg: SchoolRegimenType.Public,
  prov: Province.Valencia,
  cra: false,
  caes: false,
  jornadaContinua: false,
  ...changes,
});

const codes = (schools: School[]) => schools.map(({ codigo }) => codigo);

describe('filterSchools', () => {
  const schools = [
    createSchool({ codigo: 'ordinary' }),
    createSchool({ codigo: 'private', reg: SchoolRegimenType.Private }),
    createSchool({ codigo: 'secondary', reduNiveles: [SchoolEducationType.ESO] }),
    createSchool({ codigo: 'continuous', jornadaContinua: true }),
    createSchool({ codigo: 'alicante', prov: Province.Alicante }),
    createSchool({ codigo: 'cra', cra: true }),
    createSchool({ codigo: 'caes', caes: true }),
  ];

  // Everything selected except what each test changes
  const filter = ({
    regimens = Object.values(SchoolRegimenType),
    levels = Object.values(SchoolEducationType),
    days = Object.values(SchoolDayType),
    provinces = Object.values(Province),
    centers = Object.values(SchoolCenterType),
  }) => codes(filterSchools(schools, regimens, levels, days, provinces, centers));

  it('returns every school when all the options are selected', () => {
    expect(filter({})).toEqual(codes(schools));
  });

  it('keeps schools without known levels only when all the levels are selected', () => {
    const school = createSchool({ reduNiveles: [] });
    const search = (levels: SchoolEducationType[]) =>
      filterSchools(
        [school],
        [SchoolRegimenType.Public],
        levels,
        [SchoolDayType.Splitted],
        [Province.Valencia],
        [SchoolCenterType.ORD],
      );
    expect(search(Object.values(SchoolEducationType))).toHaveLength(1);
    expect(search([SchoolEducationType.Primaria])).toHaveLength(0);
  });

  it('filters by each criterion', () => {
    expect(filter({ regimens: [SchoolRegimenType.Private] })).toEqual(['private']);
    expect(filter({ levels: [SchoolEducationType.ESO] })).toEqual(['secondary']);
    expect(filter({ days: [SchoolDayType.Continue] })).toEqual(['continuous']);
    expect(filter({ provinces: [Province.Alicante] })).toEqual(['alicante']);
  });

  it('treats as ordinary the schools that are neither CRA nor CAES', () => {
    expect(filter({ centers: [SchoolCenterType.CRA] })).toEqual(['cra']);
    expect(filter({ centers: [SchoolCenterType.CAES] })).toEqual(['caes']);
    expect(filter({ centers: [SchoolCenterType.ORD] })).not.toContain('cra');
    expect(filter({ centers: [SchoolCenterType.ORD] })).toHaveLength(5);
  });
});

describe('populateSchoolsByZipCodeWithTimeAndDist', () => {
  const times = [{ zcTo: 3001, dist: 12, time: 20 }];

  it('adds five minutes to the travel time', () => {
    const [school] = populateSchoolsByZipCodeWithTimeAndDist(
      [createSchool({ cp: '03001' })],
      times,
      3690,
    );
    expect(school).toMatchObject({ dist: 12, time: 25 });
  });

  it('finds the schools of the own zip code when it starts with zero', () => {
    const [school] = populateSchoolsByZipCodeWithTimeAndDist(
      [createSchool({ cp: '03690' })],
      times,
      3690,
    );
    expect(school).toMatchObject({ dist: 0, time: 5 });
  });

  it('leaves out the schools without a travel time', () => {
    expect(
      populateSchoolsByZipCodeWithTimeAndDist([createSchool({ cp: '12001' })], times, 3690),
    ).toEqual([]);
  });
});

describe('sorting and limits', () => {
  const near = { ...createSchool({ codigo: 'near' }), dist: 10, time: 15 };
  const far = { ...createSchool({ codigo: 'far' }), dist: 40, time: 50 };
  const alsoNear = { ...near, codigo: 'also near' };

  it('sorts by time, keeps the order of ties and does not change the original list', () => {
    const schools = [far, near, alsoNear];
    expect(codes(sortSchoolsByTime(schools))).toEqual(['near', 'also near', 'far']);
    expect(codes(schools)).toEqual(['far', 'near', 'also near']);
  });

  it('includes the schools that are exactly at the limit', () => {
    const schools = [near, far];
    expect(codes(filterSchoolsByTimeOrDistance(schools, FilterType.Distance, 10))).toEqual([
      'near',
    ]);
    expect(codes(filterSchoolsByTimeOrDistance(schools, FilterType.Time, 14))).toEqual([]);
    expect(codes(filterSchoolsByTimeOrDistance(schools, FilterType.Time, 50))).toEqual([
      'near',
      'far',
    ]);
  });

  it('rounds the maximums up to the next ten', () => {
    const times = [
      { zcTo: 1, dist: 171, time: 240 },
      { zcTo: 2, dist: 5, time: 9 },
    ];
    expect(getMaxDistance(times)).toBe(180);
    expect(getMaxTime(times)).toBe(240);
  });

  it('has default maximums while there are no travel times', () => {
    expect(getMaxDistance(null)).toBe(250);
    expect(getMaxTime(null)).toBe(300);
  });
});

it('links to the record of the school in the chosen language', () => {
  const url = new URL(moreInfo('46005648', 'va'));
  expect(url.searchParams.get('codigoCentro')).toBe('46005648');
  expect(url.searchParams.get('lang')).toBe('va');
});
