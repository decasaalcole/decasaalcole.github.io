import { describe, expect, it } from 'vitest';
import {
  Province,
  RawSchoolRegimenType,
  School,
  SchoolEducationLevel,
  SchoolEducationType,
  SchoolKind,
  SchoolRegimenType,
  rawSchool,
} from '../src/types/types.ts';
import { createFiles, prepareSchool, schoolKind, toGeoJson } from './schoolData.ts';

const createRawSchool = (changes: Partial<rawSchool>) =>
  ({
    codigo: 'x',
    denGenEs: 'CEIP LA RAMBLA',
    muni: 'ALACANT',
    cp: '03001',
    reg: RawSchoolRegimenType.Public,
    ...changes,
  }) as rawSchool;

describe('prepareSchool', () => {
  it('takes the province from the zip code', () => {
    expect(prepareSchool(createRawSchool({ cp: '03001' })).prov).toBe(Province.Alicante);
    expect(prepareSchool(createRawSchool({ cp: '12001' })).prov).toBe(Province.Castellon);
    expect(prepareSchool(createRawSchool({ cp: '46001' })).prov).toBe(Province.Valencia);
  });

  it('turns the ownership into its short code', () => {
    const regimenOf = (reg: string) => prepareSchool(createRawSchool({ reg })).reg;
    expect(regimenOf(RawSchoolRegimenType.Private)).toBe(SchoolRegimenType.Private);
    expect(regimenOf(RawSchoolRegimenType.PrivateConc)).toBe(SchoolRegimenType.PrivateConc);
  });

  it('shows only the levels with units but filters by all of them, without repeating', () => {
    const school = prepareSchool(
      createRawSchool({
        niveles: [
          { nivel: SchoolEducationLevel.EP, uni_act: '6', uni_auto: '9' },
          { nivel: SchoolEducationLevel.CICLOS, uni_act: '0' },
          { nivel: SchoolEducationLevel.FP },
        ],
      }),
    );
    expect(school.niveles).toEqual([{ nivel: SchoolEducationLevel.EP, uni_act: '6' }]);
    expect(school.reduNiveles).toEqual([SchoolEducationType.Primaria, SchoolEducationType.FP]);
  });

  it('reads the type of day and of center from the additional information', () => {
    const school = prepareSchool(
      createRawSchool({
        info: ['Jornada escolar modificada', 'Centro Singular (CAES)'],
        horario: ['JORNADA ESCOLAR', 'Jornada lectiva de 9 a 14 h.'],
      }),
    );
    expect(school).toMatchObject({
      jornadaContinua: true,
      caes: true,
      horario: ['Jornada lectiva de 9 a 14 h.'],
    });
  });

  it('accepts schools without the optional lists', () => {
    expect(prepareSchool(createRawSchool({}))).toMatchObject({
      horario: [],
      niveles: [],
      reduNiveles: [],
      caes: false,
      jornadaContinua: false,
    });
  });
});

it('takes the kind of school from its levels', () => {
  const kindOf = (...levels: string[]) =>
    schoolKind(createRawSchool({ niveles: levels.map((nivel) => ({ nivel })) }));
  const { EI1, EI2, EP, ESP, ESO, BACH, CICLOS, ADU } = SchoolEducationLevel;

  expect(kindOf(EI1)).toBe(SchoolKind.Nursery);
  expect(kindOf(EI2, EP, ESP)).toBe(SchoolKind.Primary);
  expect(kindOf(ESO, BACH, CICLOS)).toBe(SchoolKind.Secondary);
  expect(kindOf(EI2, EP, ESO)).toBe(SchoolKind.PrimaryAndSecondary);
  expect(kindOf(CICLOS)).toBe(SchoolKind.Vocational);
  expect(kindOf(ESP)).toBe(SchoolKind.Special);
  expect(kindOf(ADU)).toBe(SchoolKind.Adults);
  expect(kindOf('ENSEÑANZAS PROFESIONALES DE MÚSICA')).toBe(SchoolKind.Arts);
  expect(kindOf('IDIOMAS')).toBe(SchoolKind.Other);
  expect(kindOf()).toBe(SchoolKind.Other);
});

it('draws the public schools last, on top of the others', () => {
  const school = (reg: SchoolRegimenType) => ({
    ...prepareSchool(createRawSchool({})),
    kind: SchoolKind.Primary,
    reg,
  });
  const { features } = toGeoJson([
    school(SchoolRegimenType.Public),
    school(SchoolRegimenType.PrivateConc),
    school(SchoolRegimenType.Private),
  ]);
  expect(features.map(({ properties }) => properties.reg)).toEqual([
    SchoolRegimenType.Private,
    SchoolRegimenType.PrivateConc,
    SchoolRegimenType.Public,
  ]);
});

// Checks on the real data, to notice a wrong update of src/assets/data
// IES Alcalans (Montserrat): the registry data has 0,0. Remove it from here when it is corrected
const WITHOUT_COORDINATES = ['46023924'];

describe('generated files', () => {
  const files = createFiles();
  const schools: School[] = JSON.parse(files.get('data/schools.json')!);

  it('has each school once, also on the map', () => {
    expect(schools.length).toBeGreaterThan(3000);
    expect(new Set(schools.map(({ codigo }) => codigo)).size).toBe(schools.length);
    expect(JSON.parse(files.get('data/map.json')!).features).toHaveLength(schools.length);
  });

  it('has complete zip codes and coordinates inside the region', () => {
    const wrong = schools.filter(
      ({ cp, lat, long }) =>
        !/^(03|12|46)\d{3}$/.test(cp) ||
        !(Number(lat) > 37.8 && Number(lat) < 40.8) ||
        !(Number(long) > -1.6 && Number(long) < 0.6),
    );
    expect(wrong.map(({ codigo }) => codigo)).toEqual(WITHOUT_COORDINATES);
  });

  it('names the travel times files without the leading zero', () => {
    expect(files.has('data/times/3001.json')).toBe(true);
    expect(files.has('data/times/03001.json')).toBe(false);
  });
});
