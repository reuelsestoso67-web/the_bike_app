import { BACOLOD, type Point } from './geo';

export type Place = { name: string; detail: string; point: Point };

// Free OpenStreetMap search (photon.komoot.io), fair-use only. Only the typed
// text is sent, never the user's position. Swap providers here if usage grows.
export async function searchPlaces(query: string, signal: AbortSignal): Promise<Place[]> {
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}` +
    `&lat=${BACOLOD[0]}&lon=${BACOLOD[1]}&limit=5`;
  // The service refuses Android's default "okhttp" identifier (403), so name the app.
  const res = await fetch(url, { signal, headers: { 'User-Agent': 'workout-app-prototype/1.0' } });
  if (!res.ok) throw new Error('search failed');
  const data: {
    features: {
      properties: Record<string, string | undefined>;
      geometry: { coordinates: [number, number] };
    }[];
  } = await res.json();

  return data.features
    .filter((f) => f.properties.name && f.properties.countrycode === 'PH')
    .map(({ properties: p, geometry }) => ({
      name: p.name!.slice(0, 120),
      detail: [p.locality ?? p.street, p.city ?? p.county].filter(Boolean).join(', '),
      point: [geometry.coordinates[1], geometry.coordinates[0]] as Point,
    }));
}
