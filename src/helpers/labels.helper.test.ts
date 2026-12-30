import { describe, expect, it } from 'vitest';
import { es } from '../i18n/es';
import { va } from '../i18n/va';
import { Province, School, SchoolEducationType, SchoolRegimenType } from '../types/types';
import {
  describeFilters,
  levelLabel,
  schoolAddress,
  schoolSchedule,
  toMapLabel,
  toReadableName,
} from './labels.helper';

it('removes the generic part of the nursery schools from the map labels', () => {
  expect(toMapLabel('CENTRE PRIV. ED. INF. 1er CICLE LA MAR SALADA')).toBe('La Mar Salada');
  expect(toMapLabel('CENTRO PRIV. ED. INFANTIL PEQUEMOCIONES')).toBe('Pequemociones');
  expect(toMapLabel('CEIP LA RAMBLA')).toBe(toReadableName('CEIP LA RAMBLA'));
});

describe('toReadableName', () => {
  it.each([
    ['CEIP LA RAMBLA', 'CEIP La Rambla'],
    ['CEIP JAUME I', 'CEIP Jaume I'],
    ["IES L'ALLUSSER", "IES L'Allusser"],
    ['CEIP BERTOMEU LLORENS I ROYO', 'CEIP Bertomeu Llorens i Royo'],
    ['EI 1er CICLE MUNICIPAL EL XÚQUER', 'EI 1er Cicle Municipal El Xúquer'],
    ['CENTRE PRIVAT PUREZA DE MARÍA-GRAO', 'Centre Privat Pureza de María-Grao'],
    ['VILA-REAL', 'Vila-real'],
  ])('%s', (text, expected) => {
    expect(toReadableName(text)).toBe(expected);
  });
});

describe('school texts', () => {
  const school = {
    dir: 'Calle MAYOR, S/N',
    cp: '03690',
    muni: 'SANT VICENT DEL RASPEIG',
  } as School;

  it('writes the address with the leading zero of the zip code', () => {
    expect(schoolAddress(es, school)).toBe('C/ Mayor, s/n, 03690 Sant Vicent del Raspeig');
  });

  it('summarizes the schedule in each language', () => {
    const splitDay = { jornadaContinua: false, horario: ['Jornada lectiva de mañana y tarde.'] };
    const continuousDay = { jornadaContinua: true, horario: ['Jornada lectiva de 9 a 14 h.'] };
    expect(schoolSchedule(es, splitDay as School)).toBe(es.school.splitDay);
    expect(schoolSchedule(va, continuousDay as School)).toBe(va.school.continuousDay);
  });

  it('shows an unknown schedule as it is', () => {
    const other = { jornadaContinua: false, horario: ['Solo tardes'] };
    expect(schoolSchedule(es, other as School)).toBe('Solo tardes');
  });

  it('shows an unknown level in sentence case', () => {
    expect(levelLabel(es, 'BACHILLERATO')).toBe('Bachillerato');
  });
});

describe('describeFilters', () => {
  const describeWith = (provinces: Province[]) =>
    describeFilters(es, [SchoolRegimenType.Public], [SchoolEducationType.ESO], provinces);

  it('names the provinces unless all of them are selected', () => {
    expect(describeWith([Province.Alicante])).toBe('Público · ESO · Alicante');
    expect(describeWith(Object.values(Province))).toBe('Público · ESO · Las tres provincias');
  });
});
