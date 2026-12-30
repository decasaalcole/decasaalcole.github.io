import type { Plugin } from 'vite';
import craSchools from '../src/assets/data/schools_cra.json' with { type: 'json' };
import rawSchools from '../src/assets/data/schools.json' with { type: 'json' };
import travelTimes from '../src/assets/data/travel_times.json' with { type: 'json' };
import { toMapLabel, toReadableName } from '../src/helpers/labels.helper.ts';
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

// Prepares the data at build time, so the browser downloads only what each page needs:
//   data/schools.json     schools of the search page, with the fields it uses
//   data/map.json         schools of the map, as GeoJSON
//   data/times/<cp>.json  travel times from one zip code
// The dev server answers the same addresses.

const EDUCATION_LEVELS: Partial<Record<string, SchoolEducationType>> = {
  [SchoolEducationLevel.EI1]: SchoolEducationType.Infantil1,
  [SchoolEducationLevel.EI2]: SchoolEducationType.Infantil2,
  [SchoolEducationLevel.EP]: SchoolEducationType.Primaria,
  [SchoolEducationLevel.ESP]: SchoolEducationType.Especial,
  [SchoolEducationLevel.ESO]: SchoolEducationType.ESO,
  [SchoolEducationLevel.ESO1]: SchoolEducationType.ESO,
  [SchoolEducationLevel.BACH]: SchoolEducationType.Bachillerato,
  [SchoolEducationLevel.CICLOS]: SchoolEducationType.FP,
  [SchoolEducationLevel.FP]: SchoolEducationType.FP,
  [SchoolEducationLevel.MODULOS]: SchoolEducationType.FP,
  [SchoolEducationLevel.PROF_INICIAL]: SchoolEducationType.FP,
  [SchoolEducationLevel.HOGAR]: SchoolEducationType.FP,
  [SchoolEducationLevel.ADU]: SchoolEducationType.Adultos,
};

const REGIMENS: Partial<Record<string, SchoolRegimenType>> = {
  [RawSchoolRegimenType.Public]: SchoolRegimenType.Public,
  [RawSchoolRegimenType.Private]: SchoolRegimenType.Private,
  [RawSchoolRegimenType.PrivateConc]: SchoolRegimenType.PrivateConc,
};

const PROVINCES: Partial<Record<string, Province>> = {
  '12': Province.Castellon,
  '46': Province.Valencia,
  '03': Province.Alicante,
};

// The registry has no schedule for most of the schools. This is the text the previous
// website of the registry showed for them, so it is not confirmed for each school
const DEFAULT_SCHEDULE = 'Jornada lectiva de mañana y tarde';

function prepareSchedule(school: rawSchool, jornadaContinua: boolean): string[] {
  const schedule = school.horario?.filter((text) => !text.includes('JORNADA')) ?? [];
  return schedule.length > 0 || jornadaContinua ? schedule : [DEFAULT_SCHEDULE];
}

export function prepareSchool(school: rawSchool): School {
  const levels = school.niveles ?? [];
  const types = levels.map(({ nivel }) => EDUCATION_LEVELS[nivel]);
  const jornadaContinua = school.info?.includes('Jornada escolar modificada') ?? false;

  return {
    codigo: school.codigo,
    denGenEs: school.denGenEs,
    dir: school.dir,
    cp: school.cp,
    muni: school.muni,
    tel: school.tel,
    lat: school.lat,
    long: school.long,
    horario: prepareSchedule(school, jornadaContinua),
    niveles: levels
      .filter(({ uni_act }) => uni_act && uni_act !== '0')
      .map(({ nivel, uni_act }) => ({ nivel, uni_act: uni_act! })),
    reduNiveles: [...new Set(types.filter((type) => type !== undefined))],
    reg: REGIMENS[school.reg] ?? SchoolRegimenType.Public,
    prov: PROVINCES[school.cp.slice(0, 2)] ?? Province.Valencia,
    cra: (craSchools as string[]).includes(school.codigo),
    caes: school.info?.some((info) => info.includes('Centro Singular')) ?? false,
    jornadaContinua,
  };
}

// The other kinds are only for the schools without any of these
const MAIN_KINDS: [SchoolKind, RegExp][] = [
  [SchoolKind.Nursery, /^EDUCACIÓN INFANTIL PRIMER CICLO/],
  [SchoolKind.Preschool, /^EDUCACIÓN INFANTIL SEGUNDO CICLO/],
  [SchoolKind.Primary, /^EDUCACIÓN PRIMARIA/],
  [SchoolKind.Secondary, /SECUNDARIA OBLIGATORIA|^BACHILLERATO/],
  [SchoolKind.Vocational, /^CICLOS FORMATIVOS$|FORMACIÓN PROFESIONAL|^MÓDULOS|CUALIFICACIÓN/],
];

export function schoolKinds(school: rawSchool): SchoolKind[] {
  const levels = (school.niveles ?? []).map(({ nivel }) => nivel);
  const has = (pattern: RegExp) => levels.some((level) => pattern.test(level));

  const kinds = MAIN_KINDS.filter(([, pattern]) => has(pattern)).map(([kind]) => kind);
  if (kinds.length > 0) return kinds;
  if (has(/^EDUCACIÓN ESPECIAL/)) return [SchoolKind.Special];
  if (has(/MÚSICA|DANZA|ESCÉNICAS|PLÁSTICAS|DISEÑO|DRAMÁTICO|ARTÍSTICAS/)) return [SchoolKind.Arts];
  if (has(/ADULTOS/)) return [SchoolKind.Adults];
  return [SchoolKind.Other];
}

// Public schools go last so the map draws them on top
const MAP_ORDER = [
  SchoolRegimenType.Private,
  SchoolRegimenType.PrivateConc,
  SchoolRegimenType.Public,
];

export function toGeoJson(schools: (School & { kinds: SchoolKind[] })[]) {
  return {
    type: 'FeatureCollection',
    features: schools
      .toSorted((a, b) => MAP_ORDER.indexOf(a.reg) - MAP_ORDER.indexOf(b.reg))
      .map((school) => ({
        type: 'Feature',
        properties: {
          id: school.codigo,
          reg: school.reg,
          kinds: school.kinds.join('-'),
          deno: toReadableName(school.denGenEs),
          label: toMapLabel(school.denGenEs),
          muni: toReadableName(school.muni),
          tel: school.tel,
        },
        geometry: { type: 'Point', coordinates: [Number(school.long), Number(school.lat)] },
      })),
  };
}

export function createFiles(): Map<string, string> {
  const source = rawSchools as unknown as rawSchool[];
  const schools = source.map(prepareSchool);
  const mapSchools = schools.map((school, i) => ({ ...school, kinds: schoolKinds(source[i]) }));
  const files = new Map([
    ['data/schools.json', JSON.stringify(schools)],
    ['data/map.json', JSON.stringify(toGeoJson(mapSchools))],
  ]);
  for (const [zipCode, times] of Object.entries(travelTimes)) {
    files.set(`data/times/${zipCode}.json`, JSON.stringify(times));
  }
  return files;
}

export function schoolData(): Plugin {
  return {
    name: 'school-data',
    config: () => ({
      // The app knows which zip codes have travel times without asking for them
      define: { __ZIP_CODES__: JSON.stringify(Object.keys(travelTimes).map(Number)) },
    }),
    generateBundle() {
      for (const [fileName, source] of createFiles()) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
    configureServer(server) {
      const files = createFiles();
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0].slice(1);
        if (!path.startsWith('data/')) return next();
        const file = files.get(path);
        res.statusCode = file ? 200 : 404;
        res.setHeader('Content-Type', 'application/json');
        res.end(file ?? 'null');
      });
    },
  };
}
