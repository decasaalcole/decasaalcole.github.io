import type { Language } from '../i18n/language';
import {
  FilterType,
  Province,
  School,
  SchoolCenterType,
  SchoolDayType,
  SchoolEducationType,
  SchoolRegimenType,
  SchoolResult,
  ToZipCodeDistTime,
} from '../types/types';

export function filterSchools(
  schools: School[],
  regimenTypes: SchoolRegimenType[],
  educationTypes: SchoolEducationType[],
  dayTypes: SchoolDayType[],
  provinces: Province[],
  centerTypes: SchoolCenterType[],
): School[] {
  const skipProvinces = provinces.length === Object.keys(Province).length;
  const skipRegimen = regimenTypes.length === Object.keys(SchoolRegimenType).length;
  const skipEducation = educationTypes.length === Object.keys(SchoolEducationType).length;
  const skipDayType = dayTypes.length === Object.keys(SchoolDayType).length;
  const skipCenterType = centerTypes.length === Object.keys(SchoolCenterType).length;

  return schools.filter(
    (school) =>
      (skipProvinces || provinces.includes(school.prov)) &&
      (skipRegimen || regimenTypes.includes(school.reg)) &&
      (skipEducation || educationTypes.some((t) => school.reduNiveles.includes(t))) &&
      (skipDayType ||
        dayTypes.some((t) =>
          t === SchoolDayType.Continue ? school.jornadaContinua : !school.jornadaContinua,
        )) &&
      (skipCenterType ||
        centerTypes.some((t) =>
          t === SchoolCenterType.CRA
            ? school.cra
            : t === SchoolCenterType.CAES
              ? school.caes
              : !school.cra && !school.caes,
        )),
  );
}

export function populateSchoolsByZipCodeWithTimeAndDist(
  schools: School[],
  times: ToZipCodeDistTime[],
  cp: number,
): SchoolResult[] {
  const OFFSET_TIME = 5;
  const timesByZipCode = new Map(times.map((time) => [time.zcTo, time]));

  return schools.flatMap((school) => {
    // compare as numbers: the zip code has lost its leading zero ("03001" is 3001)
    const schoolCp = Number(school.cp);
    if (schoolCp === cp) return { ...school, dist: 0, time: OFFSET_TIME };

    const zc = timesByZipCode.get(schoolCp);
    return zc?.dist && zc.time ? { ...school, dist: zc.dist, time: zc.time + OFFSET_TIME } : [];
  });
}

export function sortSchoolsByTime(schools: SchoolResult[]): SchoolResult[] {
  return [...schools].sort((a, b) => a.time - b.time);
}

export function filterSchoolsByTimeOrDistance(
  schools: SchoolResult[],
  filterType: FilterType,
  filterValue: number,
): SchoolResult[] {
  const field = filterType === FilterType.Distance ? 'dist' : 'time';
  return schools.filter((school) => school[field] <= filterValue);
}

export function getMaxTime(codes: ToZipCodeDistTime[] | null): number {
  if (!codes) return 300;
  return Math.ceil(codes.reduce((max, c) => Math.max(max, c.time), 0) / 10) * 10;
}

export function getMaxDistance(codes: ToZipCodeDistTime[] | null): number {
  if (!codes) return 250;
  return Math.ceil(codes.reduce((max, c) => Math.max(max, c.dist), 0) / 10) * 10;
}

// The record of a school in the Guia de Centres Docents of the Generalitat
export function moreInfo(codigo: string, language: Language): string {
  return `https://xacen.gva.es/xacen-frontend/centro?codigoCentro=${codigo}&lang=${language}`;
}

export const directionsUrl = (lat: string | number, lng: string | number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
