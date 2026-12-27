/**
 * Deterministic seeded PRNG (Mulberry32) so any match can be replayed identically.
 * Works 100% offline with zero external dependencies.
 */
export function normalizeSeed(seed: number | string): number {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (Math.floor(seed) >>> 0) || 1;
  }
  const str = String(seed || 'virtualia-1');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0 || 1;
}

export interface RngStep {
  value: number; // [0, 1)
  nextState: number;
}

export function nextRandom(state: number): RngStep {
  let t = (state + 0x6d2b79f5) | 0;
  const nextState = t >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function rollDie(state: number): { die: number; nextState: number } {
  const step = nextRandom(state);
  return { die: Math.floor(step.value * 6) + 1, nextState: step.nextState };
}

export function shuffle<T>(items: T[], state: number): { result: T[]; nextState: number } {
  const result = items.slice();
  let rng = state;
  for (let i = result.length - 1; i > 0; i--) {
    const step = nextRandom(rng);
    rng = step.nextState;
    const j = Math.floor(step.value * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return { result, nextState: rng };
}
