import { type School, SchoolKind, SchoolProperties, SchoolRegimenType } from '../types/types.ts';

// The position and the filters of the map go in the address, to share them or to come back:
//   #/mapa?pos=14/39.47/-0.37&reg=PUB&nivel=EI1,PRI
// "centro" is the code of a school to open on arrival, and goes away when the map moves.
// MapLibre has an option for this, but it replaces the hash that the router uses for the routes.

export interface MapPosition {
  zoom: number;
  lat: number;
  lng: number;
}

// An empty list does not filter
export interface MapFilters {
  regimens: SchoolRegimenType[];
  kinds: SchoolKind[];
}

export const NO_FILTERS: MapFilters = { regimens: [], kinds: [] };

// The same filters that applyFilters() gives to the map, to count the schools
export const matchesFilters = (
  { reg, kinds }: Pick<SchoolProperties, 'reg' | 'kinds'>,
  filters: MapFilters,
): boolean =>
  (filters.regimens.length === 0 || filters.regimens.includes(reg)) &&
  (filters.kinds.length === 0 || filters.kinds.some((kind) => kinds.split('-').includes(kind)));

const MAP_ROUTE = '#/mapa';

function parsePosition(text: string): MapPosition | undefined {
  const parts = text.split('/');
  if (parts.length !== 3 || parts.some((part) => part.trim() === '')) return undefined;

  const [zoom, lat, lng] = parts.map(Number);
  // Comparisons with NaN are false, so this also rejects texts
  const isValid = zoom >= 0 && zoom <= 22 && Math.abs(lat) <= 85 && Math.abs(lng) <= 180;
  return isValid ? { zoom, lat, lng } : undefined;
}

const parseList = <T extends string>(text: string | null, values: T[]): T[] => {
  const codes = (text ?? '').split(',');
  return values.filter((value) => codes.includes(value));
};

// undefined if the address is not the one of the map
export function parseMapHash(
  hash: string,
): { position?: MapPosition; filters: MapFilters; school?: string } | undefined {
  const [route, query] = hash.split('?');
  if (route !== MAP_ROUTE) return undefined;

  const params = new URLSearchParams(query);
  return {
    position: parsePosition(params.get('pos') ?? ''),
    school: params.get('centro') ?? undefined,
    filters: {
      regimens: parseList(params.get('reg'), Object.values(SchoolRegimenType)),
      kinds: parseList(params.get('nivel'), Object.values(SchoolKind)),
    },
  };
}

export function formatMapHash(
  { zoom, lat, lng }: MapPosition,
  filters: MapFilters,
  school?: string,
): string {
  const round = (value: number, decimals: number) => Number(value.toFixed(decimals));
  const params = [`pos=${round(zoom, 2)}/${round(lat, 5)}/${round(lng, 5)}`];
  if (filters.regimens.length > 0) params.push(`reg=${filters.regimens.join(',')}`);
  if (filters.kinds.length > 0) params.push(`nivel=${filters.kinds.join(',')}`);
  if (school) params.push(`centro=${school}`);
  return `${MAP_ROUTE}?${params.join('&')}`;
}

const SCHOOL_ZOOM = 17; // close enough to see the names of the schools around

// Route of the map centered on a school, with its popup open. The registry has 0,0 when it does not know the place
export function schoolMapRoute({
  codigo,
  lat,
  long,
}: Pick<School, 'codigo' | 'lat' | 'long'>): string | undefined {
  const position = { zoom: SCHOOL_ZOOM, lat: Number(lat), lng: Number(long) };
  if (!position.lat || !position.lng) return undefined;
  return formatMapHash(position, NO_FILTERS, codigo).slice(1); // the router adds the "#"
}
