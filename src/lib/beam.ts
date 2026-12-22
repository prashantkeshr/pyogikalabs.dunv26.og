export type Support = 'simple' | 'cantilever';

// L in m, P (point load at a) in kN, w (uniform load over the whole span) in kN/m
export function solveBeam(support: Support, L: number, P: number, a: number, w: number) {
  const total = P + w * L;
  const momentAboutLeft = P * a + (w * L * L) / 2;
  const RB = support === 'simple' ? momentAboutLeft / L : 0;
  const RA = total - RB;
  const MA = support === 'cantilever' ? momentAboutLeft : 0;
  const shear = (x: number) => RA - w * x - (x > a ? P : 0);
  const moment = (x: number) => -MA + RA * x - (w * x * x) / 2 - (x > a ? P * (x - a) : 0);

  const xs = Array.from({ length: 201 }, (_, i) => (i * L) / 200);
  xs.push(a, a + 1e-9);
  if (w > 0) for (const x of [RA / w, (RA - P) / w]) if (x >= 0 && x <= L) xs.push(x);
  xs.sort((p, q) => p - q);

  const peak = (f: (x: number) => number) =>
    xs.reduce((best, x) => (Math.abs(f(x)) > Math.abs(best.value) ? { x, value: f(x) } : best), { x: 0, value: f(0) });

  return { RA, RB, MA, shear, moment, xs, maxShear: peak(shear), maxMoment: peak(moment) };
}
