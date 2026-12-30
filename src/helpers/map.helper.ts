// The map position goes in the address, to share it or to come back to it: #/mapa?pos=14/39.47/-0.37
// MapLibre has an option for this, but it replaces the hash that the router uses for the routes.

export interface MapPosition {
  zoom: number;
  lat: number;
  lng: number;
}

const MAP_ROUTE = '#/mapa';

export function parseMapPosition(hash: string): MapPosition | undefined {
  const [route, query = ''] = hash.split('?');
  if (route !== MAP_ROUTE) return undefined;

  const parts = (new URLSearchParams(query).get('pos') ?? '').split('/');
  if (parts.length !== 3 || parts.some((part) => part.trim() === '')) return undefined;

  const [zoom, lat, lng] = parts.map(Number);
  // Comparisons with NaN are false, so this also rejects texts
  const isValid = zoom >= 0 && zoom <= 22 && Math.abs(lat) <= 85 && Math.abs(lng) <= 180;
  return isValid ? { zoom, lat, lng } : undefined;
}

export function formatMapPosition({ zoom, lat, lng }: MapPosition): string {
  const round = (value: number, decimals: number) => Number(value.toFixed(decimals));
  return `${MAP_ROUTE}?pos=${round(zoom, 2)}/${round(lat, 5)}/${round(lng, 5)}`;
}
