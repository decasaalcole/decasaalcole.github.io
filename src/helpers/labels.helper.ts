import type { Texts } from '../i18n/es';
import {
  Province,
  RawSchoolRegimenType,
  School,
  SchoolEducationType,
  SchoolRegimenType,
} from '../types/types';

export interface Option<T> {
  value: T;
  label: string;
}

export const toOptions = <T extends string>(labels: Record<T, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label })) as Option<T>[];

const labelsOf = <T extends string>(labels: Record<T, string>, selected: T[]) =>
  toOptions(labels)
    .filter(({ value }) => selected.includes(value))
    .map(({ label }) => label)
    .join(', ');

const RAW_REGIMENS: Record<string, SchoolRegimenType> = {
  [RawSchoolRegimenType.Public]: SchoolRegimenType.Public,
  [RawSchoolRegimenType.PrivateConc]: SchoolRegimenType.PrivateConc,
  [RawSchoolRegimenType.Private]: SchoolRegimenType.Private,
};

// Same labels as the list, from the value of the registry
export const rawRegimenLabel = (t: Texts, regimen: string) =>
  t.regimen[RAW_REGIMENS[regimen]] ?? regimen;

export function levelLabel(t: Texts, level: string): string {
  return t.levels[level] ?? level.charAt(0) + level.slice(1).toLocaleLowerCase('es');
}

// Short summary of the main filters, shown on phones while the filters are collapsed
export function describeFilters(
  t: Texts,
  regimens: SchoolRegimenType[],
  levels: SchoolEducationType[],
  provinces: Province[],
): string {
  return [
    labelsOf(t.regimen, regimens),
    labelsOf(t.education, levels),
    provinces.length === Object.keys(t.province).length
      ? t.filters.allProvinces
      : labelsOf(t.province, provinces),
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

export function schoolAddress(t: Texts, school: School): string {
  const [type, ...rest] = school.dir.trim().replace(/,$/, '').split(/\s+/);
  const street = rest
    .join(' ')
    .replace(/\bS\/N\b/i, '')
    .trim();
  // The street type goes first so the words after it are not treated as the start of a name
  const name = toReadableName(`x ${street}`).slice(2).replace(/,$/, '');
  const noNumber = /\bS\/N\b/i.test(school.dir) ? ', s/n' : '';

  return `${t.streetTypes[type] ?? type} ${name}${noNumber}, ${school.cp} ${toReadableName(school.muni)}`;
}

export function schoolSchedule(t: Texts, school: School): string {
  const text = school.horario.join(' ');
  if (school.jornadaContinua && text.includes('9 a 14')) {
    return t.school.continuousDay;
  }
  if (text.includes('mañana y tarde')) return t.school.splitDay;
  return text;
}
