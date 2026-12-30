export enum RawSchoolRegimenType {
  Public = 'PÚBLICO',
  Private = 'PRIVADO',
  PrivateConc = 'PRIVADO - CONCERTADO',
}

export enum SchoolRegimenType {
  Public = 'PUB',
  Private = 'PRIV',
  PrivateConc = 'CONC',
}

export enum SchoolEducationType {
  Infantil1 = 'EI1',
  Infantil2 = 'EI2',
  Primaria = 'EP',
  Especial = 'ESP',
  ESO = 'SEC',
  Bachillerato = 'BACH',
  FP = 'FP',
  Adultos = 'ADU',
}

// What a school teaches, for the icons and the filters of the map
export enum SchoolKind {
  Nursery = 'EI1', // 0 to 3 years
  Preschool = 'EI2', // 3 to 6 years
  Primary = 'PRI',
  Secondary = 'SEC',
  Vocational = 'FP',
  Special = 'ESP',
  Adults = 'ADU',
  Arts = 'ART',
  Other = 'OTHER',
}

export enum FilterType {
  Distance = 'dist',
  Time = 'time',
}

export enum SchoolCenterType {
  ORD = 'ORD',
  CRA = 'CRA',
  CAES = 'CAES',
}

export enum SchoolDayType {
  Continue = 'cont',
  Splitted = 'par',
}

export enum Province {
  Castellon = 'Castelló',
  Valencia = 'València',
  Alicante = 'Alacant',
}

export type BtnValue =
  | SchoolRegimenType
  | SchoolEducationType
  | SchoolDayType
  | Province
  | SchoolCenterType
  | FilterType;

export interface FinderProps {
  regimenTypes: SchoolRegimenType[];
  setRegimenTypes: (value: SchoolRegimenType) => void;
  educationTypes: SchoolEducationType[];
  setEducationTypes: (value: SchoolEducationType) => void;
  dayTypes: SchoolDayType[];
  setDayTypes: (value: SchoolDayType) => void;
  provinces: Province[];
  setProvinces: (value: Province) => void;
  centerTypes: SchoolCenterType[];
  setCenterTypes: (value: SchoolCenterType) => void;
  filterType: FilterType;
  setFilterType: (value: FilterType) => void;
  filterValue: number;
  setFilterValue: (value: number | number[]) => void;
  maxTime: number;
  maxDistance: number;
  isOpen: boolean;
  onClose: () => void;
}

export interface BtnProps<T extends BtnValue = BtnValue> {
  text: string;
  value: T;
  selected: boolean;
  setSelected: (value: T) => void;
}

export interface RawTime {
  Codigo: number;
  Denominacion: string;
}

export interface ToZipCodeDistTime {
  zcTo: number;
  dist: number;
  time: number;
}

export enum SchoolEducationLevel {
  EI1 = 'EDUCACIÓN INFANTIL PRIMER CICLO',
  EI2 = 'EDUCACIÓN INFANTIL SEGUNDO CICLO',
  EP = 'EDUCACIÓN PRIMARIA',
  ESP = 'EDUCACIÓN ESPECIAL',
  ESO = 'EDUCACIÓN SECUNDARIA OBLIGATORIA',
  ESO1 = 'EDUCACIÓN SECUNDARIA OBLIGATORIA 1er CICLO',
  BACH = 'BACHILLERATO',
  CICLOS = 'CICLOS FORMATIVOS',
  FP = 'EDUCACIÓN DE FORMACIÓN PROFESIONAL',
  ADU = 'EDUCACIÓN DE ADULTOS',
  MODULOS = 'MÓDULOS PROFESIONALES',
  HOGAR = 'ESCUELAS HOGAR',
  PROF_INICIAL = 'PROGRAMAS DE CUALIFICACIÓN PROFESIONAL INICIAL',
}

export interface SchoolLevel {
  nivel: string;
  uni_auto?: string;
  pues_auto?: string;
  uni_act?: string;
  pues_act?: string;
}

export interface rawSchool {
  codigo: string; // codigo de la escuela
  denGenEs: string; // nombre base de la escuela en castellano
  denGenVal: string; // nombre base de la escuela en valenciano
  denEspec: string; // nombre de la escuela
  deno: string; // nombre completo de la escuela
  reg: string; // regimen de la escuela (Públic, Privado, Concertado)
  dir: string; // dirección de la escuela
  muni: string; // localidad de la escuela
  com: string; // comarca de la escuela
  prov: string; // provincia de la escuela
  cp: string; // código postal de la escuela
  tel: string; // teléfono de la escuela
  fax: string; // fax de la escuela
  email: string; // email de la escuela
  cif: string; // cif de la escuela
  long: string; // longitud de la escuela
  lat: string; // latitud de la escuela
  titular: string; // titular de la escuela
  inst: string[]; // instalaciones de la escuela
  horario: string[]; // horario de la escuela
  info: string[]; // información adicional de la escuela
  niveles: SchoolLevel[]; // niveles autorizados de la escuela
}

// A school as the app downloads it, see build/schoolData.ts
export interface School {
  codigo: string;
  denGenEs: string;
  dir: string;
  cp: string;
  muni: string;
  tel: string;
  lat: string;
  long: string;
  horario: string[];
  niveles: { nivel: string; uni_act: string }[]; // only the levels with units
  reduNiveles: SchoolEducationType[];
  reg: SchoolRegimenType;
  prov: Province;
  cra: boolean;
  caes: boolean;
  jornadaContinua: boolean;
}

// A school of the results, with its distance from the zip code
export interface SchoolResult extends School {
  dist: number;
  time: number;
}

export type SchoolProperties = {
  id: string;
  reg: SchoolRegimenType;
  kinds: string; // SchoolKind codes joined by "-", as the map cannot filter by lists
  deno: string;
  label: string; // short name
  muni: string;
  tel?: string;
};
