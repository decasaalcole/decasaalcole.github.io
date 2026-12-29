import {
  Province,
  School,
  SchoolCenterType,
  SchoolDayType,
  SchoolEducationLevel,
  SchoolEducationType,
  SchoolRegimenType,
} from '../types/types';

export interface Option<T> {
  value: T;
  label: string;
}

export const EDUCATION_OPTIONS: Option<SchoolEducationType>[] = [
  { value: SchoolEducationType.Infantil1, label: 'Infantil 1.er ciclo' },
  { value: SchoolEducationType.Infantil2, label: 'Infantil 2.º ciclo' },
  { value: SchoolEducationType.Primaria, label: 'Primaria' },
  { value: SchoolEducationType.ESO, label: 'ESO' },
  { value: SchoolEducationType.Bachillerato, label: 'Bachillerato' },
  { value: SchoolEducationType.FP, label: 'FP' },
  { value: SchoolEducationType.Especial, label: 'Especial' },
  { value: SchoolEducationType.Adultos, label: 'Adultos' },
];

export const REGIMEN_OPTIONS: Option<SchoolRegimenType>[] = [
  { value: SchoolRegimenType.Public, label: 'Público' },
  { value: SchoolRegimenType.PrivateConc, label: 'Concertado' },
  { value: SchoolRegimenType.Private, label: 'Privado' },
];

export const DAY_TYPE_OPTIONS: Option<SchoolDayType>[] = [
  { value: SchoolDayType.Continue, label: 'Continua' },
  { value: SchoolDayType.Splitted, label: 'Partida' },
];

export const PROVINCE_OPTIONS: Option<Province>[] = [
  { value: Province.Castellon, label: 'Castellón' },
  { value: Province.Valencia, label: 'Valencia' },
  { value: Province.Alicante, label: 'Alicante' },
];

export const CENTER_TYPE_OPTIONS: Option<SchoolCenterType>[] = [
  { value: SchoolCenterType.ORD, label: 'Ordinario' },
  { value: SchoolCenterType.CRA, label: 'Rural agrupado' },
  { value: SchoolCenterType.CAES, label: 'Singular' },
];

const LEVEL_LABELS: Partial<Record<string, string>> = {
  [SchoolEducationLevel.EI1]: 'Infantil 1.er ciclo',
  [SchoolEducationLevel.EI2]: 'Infantil 2.º ciclo',
  [SchoolEducationLevel.EP]: 'Primaria',
  [SchoolEducationLevel.ESP]: 'Especial',
  [SchoolEducationLevel.ESO]: 'ESO',
  [SchoolEducationLevel.ESO1]: 'ESO 1.er ciclo',
  [SchoolEducationLevel.ADU]: 'Adultos',
};

const labelsOf = <T>(options: Option<T>[], selected: T[]) =>
  options.filter(({ value }) => selected.includes(value)).map(({ label }) => label);

export function regimenLabel(regimen: string): string {
  return REGIMEN_OPTIONS.find(({ value }) => value === regimen)?.label ?? '';
}

export function levelLabel(level: string): string {
  return LEVEL_LABELS[level] ?? level.charAt(0) + level.slice(1).toLocaleLowerCase('es');
}

// Short summary of the main filters, shown on phones while the filters are collapsed
export function describeFilters(
  regimens: SchoolRegimenType[],
  levels: SchoolEducationType[],
  provinces: Province[],
): string {
  return [
    labelsOf(REGIMEN_OPTIONS, regimens).join(', '),
    labelsOf(EDUCATION_OPTIONS, levels).join(', '),
    provinces.length === PROVINCE_OPTIONS.length
      ? 'Las tres provincias'
      : labelsOf(PROVINCE_OPTIONS, provinces).join(', '),
  ].join(' · ');
}

// The registry writes names and addresses in capitals: these helpers turn them into sentence case

const ACRONYMS = new Set(
  'CEIP CEE CEP CFPA CIPFP CPFPA CRA CV EI EOI FP FPA FVCV IES SL ONCE UPV'.split(' '),
);
const ARTICLES = new Set('el la els les los las lo'.split(' '));
const LINK_WORDS = new Set('a al amb d de del dels e en i para per por y'.split(' '));
// Words that end the generic part of a name, so an article after them starts the proper name
const NAME_STARTS = new Set(
  'ciclo cicle infantil municipal música danza dansa privat privado'.split(' '),
);
const ROMAN_NUMERAL = /^(?=[IVX]{2,}$)X{0,3}(IX|IV|V?I{0,3})$/;

const capitalize = (word: string) =>
  word
    .toLocaleLowerCase('es')
    .replace(/(^|[^\p{L}\p{N}ªº·'’])(\p{L})/gu, (_, before: string, letter: string) => {
      return before + letter.toLocaleUpperCase('es');
    });

export function toReadableName(text: string): string {
  const words = text.trim().split(/\s+/);

  return words
    .map((word, i) => {
      const lower = word.toLocaleLowerCase('es');
      const previous = words[i - 1];
      const startsName =
        i === 0 ||
        ACRONYMS.has(previous) ||
        NAME_STARTS.has(previous.toLocaleLowerCase('es')) ||
        /[-–(.]$/.test(previous);

      if (ACRONYMS.has(word) || ROMAN_NUMERAL.test(word)) return word;
      // "Jaume I", "Carles I": a final "I" is a numeral, not the Valencian "and"
      if (word === 'I' && i === words.length - 1) return word;
      if (/^\d/.test(word)) return lower;
      if (lower === 'vila-real') return 'Vila-real';
      if (LINK_WORDS.has(lower) && i > 0) return lower;
      if (ARTICLES.has(lower) && !startsName) return lower;

      const elided = /^([dl])['’](.+)$/i.exec(word);
      if (elided) {
        const isArticle = lower.startsWith('l');
        const article = startsName && isArticle ? 'L' : elided[1].toLowerCase();
        const noun = ACRONYMS.has(elided[2]) ? elided[2] : capitalize(elided[2]);
        return `${article}'${noun}`;
      }
      return capitalize(word);
    })
    .join(' ');
}

const STREET_TYPES: Record<string, string> = {
  Calle: 'C/',
  Avenida: 'Av.',
  Plaza: 'Pl.',
  Carretera: 'Ctra.',
};

export function schoolAddress(school: School): string {
  const [type, ...rest] = school.dir.trim().replace(/,$/, '').split(/\s+/);
  const street = rest
    .join(' ')
    .replace(/\bS\/N\b/i, '')
    .trim();
  // The street type goes first so the words after it are not treated as the start of a name
  const name = toReadableName(`x ${street}`).slice(2).replace(/,$/, '');
  const noNumber = /\bS\/N\b/i.test(school.dir) ? ', s/n' : '';

  return `${STREET_TYPES[type] ?? type} ${name}${noNumber}, ${school.cp} ${toReadableName(school.muni)}`;
}

export function schoolSchedule(school: School): string {
  const text = school.horario.join(' ');
  if (school.jornadaContinua && text.includes('9 a 14')) {
    return 'Jornada continua, de 9 a 14 h. Actividades hasta las 17 h.';
  }
  if (text.includes('mañana y tarde')) return 'Jornada partida, mañana y tarde';
  return text;
}
