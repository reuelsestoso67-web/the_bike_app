// Group tracking maths. No React or network, so it is easy to check.
import { distanceKm, type Point } from './geo';

// The organizer sketches straight lines that do not follow roads, so be lenient.
export const OFF_ROUTE_M = 300;
// Gap behind the front before someone counts as falling behind.
const BEHIND_M = { run: 500, ride: 1500, workout: 500 };

// Distance from the route line, and how far along it the closest spot is.
export function onRoute(route: Point[], p: Point): { offM: number; alongM: number } {
  // Flat-earth metres around p: accurate enough over a few kilometres.
  const k = 111_320;
  const cos = Math.cos((p[0] * Math.PI) / 180);
  const xy = ([lat, lng]: Point) => [(lng - p[1]) * k * cos, (lat - p[0]) * k];
  let best = { offM: Infinity, alongM: 0 };
  let done = 0;
  for (let i = 1; i < route.length; i++) {
    const [ax, ay] = xy(route[i - 1]);
    const [bx, by] = xy(route[i]);
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy);
    const t = length ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (length * length))) : 0;
    const offM = Math.hypot(ax + t * dx, ay + t * dy);
    if (offM < best.offM) best = { offM, alongM: done + t * length };
    done += length;
  }
  return best;
}

// Where each person is along the sketched route, furthest first.
export function progressOf(route: Point[], positions: { user_id: string; point: Point }[]) {
  const total = route.slice(1).reduce((sum, p, i) => sum + distanceKm(route[i], p) * 1000, 0);
  const people = positions
    .map((p) => ({ user_id: p.user_id, ...onRoute(route, p.point) }))
    .filter((p) => p.offM <= OFF_ROUTE_M)
    .sort((a, b) => b.alongM - a.alongM);
  return { total, people };
}

export type Flag = 'off_route' | 'behind' | null;
type Position = { user_id: string; point: Point; accuracy: number | null; ageSec: number };

// Only fresh, accurate positions are judged, so bad GPS does not raise alarms.
const usable = (p: Position) => p.ageSec < 120 && (p.accuracy ?? 0) <= 100;

export function flagsFor(
  positions: Position[],
  route: Point[],
  type: 'run' | 'ride' | 'workout',
): Record<string, Flag> {
  const flags: Record<string, Flag> = {};
  const good = positions.filter(usable);
  const gap = BEHIND_M[type];

  if (route.length > 1) {
    const placed = good.map((p) => ({ id: p.user_id, ...onRoute(route, p.point) }));
    const onLine = placed.filter((p) => p.offM <= OFF_ROUTE_M);
    const front = Math.max(0, ...onLine.map((p) => p.alongM));
    for (const p of placed) {
      if (p.offM > OFF_ROUTE_M) flags[p.id] = 'off_route';
      else if (front - p.alongM > gap) flags[p.id] = 'behind';
    }
  } else if (good.length > 2) {
    // No route: flag whoever is far from every other person.
    for (const p of good) {
      const nearest = Math.min(
        ...good.filter((o) => o !== p).map((o) => distanceKm(p.point, o.point) * 1000),
      );
      if (nearest > gap) flags[p.user_id] = 'behind';
    }
  }
  return flags;
}
