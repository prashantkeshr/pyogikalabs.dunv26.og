import { FORMULA_LABS } from '../src/labs';
import { LABS } from '../src/data/labs';
import { search } from '../src/lib/grid';
let fail = 0; const bad = (...a: unknown[]) => { fail++; console.log('FAIL', ...a); };
const ids = LABS.map(l => l.id); const dup = ids.filter((x, i) => ids.indexOf(x) !== i); if (dup.length) bad('duplicate ids', dup);
for (const s of Object.values(FORMULA_LABS)) {
  const def = Object.fromEntries(s.params.map(p => [p.key, p.value]));
  for (const p of s.params) {
    if (!(p.value >= p.min && p.value <= p.max)) bad(s.id, p.key, 'default outside range');
    const k = (p.value - p.min) / p.step; if (Math.abs(k - Math.round(k)) > 1e-6) bad(s.id, p.key, 'default not on a slider step', p.value);
  }
  const x = s.params.find(p => p.key === s.graph[0]); if (!x) bad(s.id, 'graph input missing');
  const r = s.calc(def)[s.graph[1]]; if (!r || typeof r[1] !== 'number') bad(s.id, 'graph output not numeric', r);
  const check = (v: Record<string, number>, tag: string) => { for (const [n, val] of s.calc(v)) if ((typeof val === 'number' && !Number.isFinite(val)) || /NaN|Infinity|undefined/.test(String(val))) bad(s.id, tag, n, val); };
  check(def, 'default');
  for (const p of s.params) for (const e of [p.min, p.max]) check({ ...def, [p.key]: e }, `${p.key}=${e}`);
  const ys = new Set<number>(); if (x) for (let i = 0; i <= 20; i++) { const y = s.calc({ ...def, [x.key]: x.min + (x.max - x.min) * i / 20 })[s.graph[1]]?.[1]; if (typeof y === 'number') ys.add(+y.toPrecision(6)); }
  if (ys.size < 2) bad(s.id, 'graph is flat');
}
// reference values at default settings, worked out independently (textbook figures)
const want: Record<string, [number, number]> = {
  'spring-mass': [0, 0.6283], 'youngs-modulus': [0, 99.47], 'gear-train': [2, 28.5], lever: [0, 100], 'pulley-system': [0, 312.5], 'inclined-plane': [3, 2.356],
  'shaft-torsion': [0, 39.79], 'heat-conduction': [0, 800], 'carnot-engine': [0, 62.5], 'otto-diesel': [0, 58.48], 'venturi-meter': [1, 5.093], 'pipe-flow': [0, 25000],
  flywheel: [1, 49.35], machining: [0, 94.25], 'circular-motion': [0, 4500], 'beam-deflection': [0, 0.1975], 'column-buckling': [0, 139.5], 'concrete-mix': [0, 40.32],
  'earth-pressure': [2, 48], 'open-channel': [0, 2.656], 'dam-pressure': [1, 19.62], 'footing-pressure': [0, 165], 'sight-distance': [0, 127.5], 'soil-properties': [2, 0.6163],
  'resistor-network': [0, 650], 'voltage-divider': [0, 4], 'wheatstone-bridge': [1, 300], 'energy-bill': [1, 960], transformer: [0, 23], 'rlc-resonance': [5, 159.15],
  'rl-transient': [0, 75.85], 'three-phase': [0, 6.11], 'dc-motor': [0, 1542.6], 'solar-pv': [1, 8], 'battery-backup': [0, 6.12],
  'led-resistor': [0, 466.67], 'bjt-bias': [0, 2.404], 'opamp-inverting': [0, -5], 'opamp-noninverting': [0, 5.5], 'rc-filter': [2, 994.7], 'timer-555': [0, 1.386],
  'zener-regulator': [0, 5.1], 'adc-resolution': [0, 675], 'sampling-aliasing': [0, 300],
  'snells-law': [0, 48.59], 'coulombs-law': [0, 5.393], photoelectric: [0, 1.833], 'de-broglie': [0, 0.12264], blackbody: [1, 499.6], 'newtons-cooling': [0, 64.42],
  calorimetry: [0, 24.62], 'collision-1d': [1, 5.333], gravitation: [0, 7.67], 'time-dilation': [0, 1.6667], 'simple-microscope': [0, 20], 'standing-waves': [0, 79.06],
  'resonance-tube': [0, 15.69], 'free-fall': [0, 2.019],
  'triangle-solver': [0, 8.185], progressions: [1, 155], permutations: [0, 120], 'matrix-2x2': [0, 3], 'coordinate-line': [0, 6.708], solids: [0, 2155.1],
  dilution: [0, 0.1], buffer: [0, 4.76], 'beer-lambert': [0, 0.4], colligative: [0, -3.72], nernst: [0, 1.1], 'half-life': [0, 50], 'molar-gas': [0, 0.999],
  'reactor-design': [0, 86.47], 'mass-balance': [0, 20], 'heat-exchanger': [1, 58.98], 'raoults-law': [0, 0.6333], 'settling-velocity': [0, 0.3488], 'arrhenius-energy': [0, 1.9256],
  'population-growth': [0, 843.3], 'hardy-weinberg': [0, 48], 'surface-volume': [0, 0.6], 'cardiac-output': [0, 5.04], 'microscope-magnification': [0, 50], 'bacterial-count': [0, 1.5e9], 'energy-pyramid': [2, 20],
  'wind-turbine': [0, 630.0], 'seismic-energy': [0, 63.1], 'epicentre-distance': [0, 252], 'dew-point': [0, 21.39], 'rainwater-harvest': [0, 127.5], 'bod-test': [0, 170.8], 'planet-temperature': [1, -18.57],
  'compound-interest': [0, 220804], 'loan-emi': [0, 17995], 'break-even': [0, 60000], 'supply-demand': [0, 60], 'price-elasticity': [0, -1.222], depreciation: [1, 256000], npv: [0, 88815],
  'ip-subnetting': [0, 62], 'data-transfer': [0, 340.4], 'amdahls-law': [0, 6.4], 'password-entropy': [0, 59.54], 'shannon-capacity': [0, 166.19], 'disk-access': [0, 13.59],
  'diode-iv': [0, 0.8495], 'quadratic-solver': [1, 1], 'power-factor': [0, 0.7071], rectifier: [0, 0.3089], 'ph-scale': [0, 2],
};

let checked = 0;
for (const [id, [i, w]] of Object.entries(want)) {
  const s = FORMULA_LABS[id]; if (!s) { bad('no lab', id); continue; }
  const got = s.calc(Object.fromEntries(s.params.map(p => [p.key, p.value])))[i][1] as number; checked++;
  if (!(Math.abs(got - w) <= Math.max(Math.abs(w) * 0.01, 0.002))) bad(id, 'got', got, 'expected', w);
}
for (const s of Object.values(FORMULA_LABS)) if (!want[s.id]) console.log('no reference for', s.id);
const open = Array(9).fill(false); if (search(open, 3, 0, 8, 'BFS').path.length !== 5) bad('bfs'); if (search([false,true,false,false,true,false,false,true,false], 3, 0, 2, 'Dijkstra').path.length !== 0) bad('blocked');
console.log('formula labs', Object.keys(FORMULA_LABS).length, 'total', LABS.length, 'reference checks', checked, 'failures', fail);
