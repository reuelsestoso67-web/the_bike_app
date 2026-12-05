import * as Location from 'expo-location';

export type Point = [number, number]; // [lat, lng], as stored in workouts.route

export const BACOLOD: Point = [10.6765, 122.9509];
export const MAX_POINTS = 200;

export const toLatLng = ([latitude, longitude]: Point) => ({ latitude, longitude });

export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// Another user wrote this data, so keep only real coordinates.
export function parseRoute(value: unknown): Point[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (p): p is Point =>
      Array.isArray(p) && Math.abs(p[0] as number) <= 90 && Math.abs(p[1] as number) <= 180,
  );
}

export class LocationDenied extends Error {}

// Foreground only, asked when the user taps. The position stays on the phone.
export async function currentPosition(): Promise<Point> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw new LocationDenied('Allow location access to see what is near you.');
  if (!(await Location.hasServicesEnabledAsync())) {
    throw new Error('Turn on location (GPS) and try again.');
  }
  const found =
    (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ??
    (await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Could not get your location. Try again.')), 15_000),
      ),
    ]));
  return [found.coords.latitude, found.coords.longitude];
}
