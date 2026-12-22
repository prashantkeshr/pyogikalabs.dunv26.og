export type AcidBase = 'strong' | 'weak';
const KW = 1e-14, KA_ACETIC = 1.8e-5;

// pH of acid + NaOH from the charge balance [Na+] + [H+] = [OH-] + [A-], solved by bisection
export function calcPH(volNaOH: number, type: AcidBase, concAcid: number, concBase: number, volAcid: number): number {
  const total = volAcid + volNaOH;
  const acid = (concAcid * volAcid) / total, na = (concBase * volNaOH) / total;
  let lo = 0, hi = 14;
  for (let i = 0; i < 60; i++) {
    const pH = (lo + hi) / 2, h = 10 ** -pH;
    const anion = type === 'strong' ? acid : (acid * KA_ACETIC) / (KA_ACETIC + h);
    if (na + h - KW / h - anion > 0) lo = pH; else hi = pH;
  }
  return (lo + hi) / 2;
}
