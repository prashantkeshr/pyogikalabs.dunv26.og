export type OpticsMode = 'convex-lens' | 'concave-lens' | 'concave-mirror' | 'convex-mirror';

// Cartesian sign convention: object on the left (u < 0), distances measured rightwards are positive
export function solveImage(mode: OpticsMode, focalLen: number, objDist: number) {
  const isMirror = mode.endsWith('mirror');
  const f = mode === 'convex-lens' || mode === 'convex-mirror' ? focalLen : -focalLen;
  const u = -objDist;
  // lens: 1/v - 1/u = 1/f, mirror: 1/v + 1/u = 1/f
  const v = isMirror ? (f * u) / (u - f) : (f * u) / (u + f);
  const m = isMirror ? -v / u : v / u;
  const isReal = isMirror ? v < 0 : v > 0;
  return { u, v, f, m, isMirror, isReal };
}
