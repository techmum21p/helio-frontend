export interface ScreenPoint {
  id: number;
  x: number;
  y: number;
  priority: number;
}

/**
 * Greedy declutter: sort by priority descending (caller pre-sorts by score
 * within equal priority), then keep a point only if it's farther than
 * `minDistance` screen pixels from every already-kept point.
 */
export function declutter(points: ScreenPoint[], minDistance = 28): number[] {
  const sorted = [...points].sort((a, b) => b.priority - a.priority);
  const kept: ScreenPoint[] = [];
  for (const p of sorted) {
    const tooClose = kept.some(
      (k) => Math.hypot(k.x - p.x, k.y - p.y) < minDistance
    );
    if (!tooClose) kept.push(p);
  }
  return kept.map((p) => p.id);
}
