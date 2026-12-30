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
import rawSchools from '../src/assets/data/schools.json' with { type: 'json' };
import { createFiles, prepareSchool, schoolKinds, toGeoJson } from './schoolData.ts';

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
      niveles: [],
      reduNiveles: [],
      caes: false,
      jornadaContinua: false,
    });
  });
});

it('takes the kinds of school from its levels', () => {
  const kindsOf = (...levels: string[]) =>
    schoolKinds(createRawSchool({ niveles: levels.map((nivel) => ({ nivel })) }));
  const { EI1, EI2, EP, ESP, ESO, BACH, CICLOS, ADU } = SchoolEducationLevel;
  const { Nursery, Preschool, Primary, Secondary, Vocational, Special, Adults, Arts, Other } =
    SchoolKind;

  expect(kindsOf(EI1)).toEqual([Nursery]);
  expect(kindsOf(CICLOS, BACH, EP, EI2, ESO)).toEqual([Preschool, Primary, Secondary, Vocational]);
  expect(kindsOf(EI2, EI1, EP, ESP)).toEqual([Nursery, Preschool, Primary]);
  expect(kindsOf(ESO, ADU)).toEqual([Secondary]);
  expect(kindsOf(ESP)).toEqual([Special]);
  expect(kindsOf(ADU)).toEqual([Adults]);
  expect(kindsOf('ENSEÑANZAS PROFESIONALES DE MÚSICA')).toEqual([Arts]);
  expect(kindsOf('CICLOS FORMATIVOS DE ARTES PLÁSTICAS Y DISEÑO')).toEqual([Arts]);
  expect(kindsOf('IDIOMAS')).toEqual([Other]);
  expect(kindsOf()).toEqual([Other]);
});

it('uses the split day as the schedule of the schools without one', () => {
  const scheduleOf = (changes: Partial<rawSchool>) =>
    prepareSchool(createRawSchool(changes)).horario;
  expect(scheduleOf({})).toEqual(['Jornada lectiva de mañana y tarde']);
  expect(scheduleOf({ horario: ['Solo tardes'] })).toEqual(['Solo tardes']);
  expect(scheduleOf({ info: ['Jornada escolar modificada'] })).toEqual([]);
});

it('draws the public schools last, on top of the others', () => {
  const school = (reg: SchoolRegimenType) => ({
    ...prepareSchool(createRawSchool({})),
    kinds: [SchoolKind.Primary],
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
describe('generated files', () => {
  const files = createFiles();
  const schools: School[] = JSON.parse(files.get('data/schools.json')!);

  it('has each school once, also on the map', () => {
    expect(schools.length).toBeGreaterThan(3000);
    expect(new Set(schools.map(({ codigo }) => codigo)).size).toBe(schools.length);
    expect(JSON.parse(files.get('data/map.json')!).features).toHaveLength(schools.length);
  });

  it('has only known ownership labels, as the others would be shown as public', () => {
    const known: string[] = Object.values(RawSchoolRegimenType);
    const labels = [...new Set(rawSchools.map(({ reg }) => reg))];
    expect(labels.filter((label) => !known.includes(label))).toEqual([]);
  });

  it('has complete zip codes and coordinates inside the region', () => {
    const wrong = schools.filter(
      ({ cp, lat, long }) =>
        !/^(03|12|46)\d{3}$/.test(cp) ||
        !(Number(lat) > 37.8 && Number(lat) < 40.8) ||
        !(Number(long) > -1.6 && Number(long) < 0.6),
    );
    expect(wrong.map(({ codigo }) => codigo)).toEqual([]);
  });

  it('names the travel times files without the leading zero', () => {
    expect(files.has('data/times/3001.json')).toBe(true);
    expect(files.has('data/times/03001.json')).toBe(false);
  });
});
