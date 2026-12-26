import type { FormulaSpec } from './engine';
import mechanical from './specs/mechanical';
import civil from './specs/civil';
import electrical from './specs/electrical';
import electronics from './specs/electronics';
import chemical from './specs/chemical';
import computer from './specs/computer';
import physics from './specs/physics';
import chemistry from './specs/chemistry';
import biology from './specs/biology';
import math from './specs/math';
import earth from './specs/earth';
import commerce from './specs/commerce';

export const DEPARTMENTS = { mechanical, civil, electrical, electronics, chemical, computer, physics, chemistry, biology, math, earth, commerce };
export type Department = keyof typeof DEPARTMENTS;

export const FORMULA_LABS: Record<string, FormulaSpec> = Object.fromEntries(Object.values(DEPARTMENTS).flat().map(s => [s.id, s]));
