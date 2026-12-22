export type Process = 'isothermal' | 'isobaric' | 'isochoric' | 'adiabatic';
export const R = 8.314; // J/(mol·K); with V in litres, P comes out in kPa and P·V in J

// ratio is V2/V1, except for isochoric where volume is fixed and it is T2/T1
export function solve(process: Process, T1: number, V1: number, ratio: number, dof: 3 | 5, n = 1) {
  const Cv = (dof / 2) * R;
  const gamma = (dof + 2) / dof;
  const P1 = (n * R * T1) / V1;
  const V2 = process === 'isochoric' ? V1 : V1 * ratio;
  const T2 = process === 'isothermal' ? T1
    : process === 'adiabatic' ? T1 * Math.pow(V1 / V2, gamma - 1)
    : T1 * ratio;
  const P2 = (n * R * T2) / V2;
  const dU = n * Cv * (T2 - T1);
  const W = process === 'isothermal' ? n * R * T1 * Math.log(V2 / V1)
    : process === 'isobaric' ? P1 * (V2 - V1)
    : process === 'isochoric' ? 0
    : -dU;
  const pressureAt = (V: number) =>
    process === 'isothermal' ? (n * R * T1) / V
    : process === 'adiabatic' ? P1 * Math.pow(V1 / V, gamma)
    : P1;
  return { P1, V1, T1, P2, V2, T2, W, dU, Q: dU + W, gamma, pressureAt };
}
