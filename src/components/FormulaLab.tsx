import { useMemo, useState } from 'react';
import LabReport from './LabReport';
import type { FormulaSpec, Values } from '../labs/engine';

export function fmt(v: number | string): string {
  if (typeof v === 'string') return v;
  if (!Number.isFinite(v)) return 'Out of range';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e7 || a < 1e-3)) return v.toExponential(3).replace('e+', ' × 10^').replace('e-', ' × 10^-');
  return v.toLocaleString('en-IN', { maximumFractionDigits: a >= 1000 ? 1 : a >= 10 ? 2 : 4 });
}

const W = 640, H = 260, L = 70, R = 20, T = 16, B = 40;

function Graph({ spec, values }: { spec: FormulaSpec; values: Values }) {
  const [key, out] = spec.graph;
  const x = spec.params.find(p => p.key === key)!;
  const points = useMemo(() => {
    const steps = Math.round((x.max - x.min) / x.step);
    const n = Math.min(steps, 160);
    return Array.from({ length: n + 1 }, (_, i) => {
      const xv = x.min + Math.round((i / n) * steps) * x.step;
      const y = spec.calc({ ...values, [key]: xv })[out]?.[1];
      return { x: xv, y: typeof y === 'number' && Number.isFinite(y) ? y : null };
    });
  }, [spec, values, key, out, x]);

  const current = spec.calc(values)[out];
  const ys = points.flatMap(p => (p.y === null ? [] : [p.y]));
  if (!current || ys.length < 2) return null;
  let lo = Math.min(0, ...ys), hi = Math.max(...ys);
  if (hi === lo) hi = lo + 1;
  const px = (v: number) => L + ((v - x.min) / (x.max - x.min)) * (W - L - R);
  const py = (v: number) => H - B - ((v - lo) / (hi - lo)) * (H - T - B);
  let path = '', pen = false;
  for (const p of points) {
    if (p.y === null) { pen = false; continue; }
    path += `${pen ? 'L' : 'M'}${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`;
    pen = true;
  }
  const [label, value, unit] = current;

  return (
    <figure className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
      <figcaption className="text-xs text-slate-400 mb-1">{label} against {x.label.toLowerCase()}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Graph of ${label} against ${x.label}`}>
        {[0, 0.25, 0.5, 0.75, 1].map(f => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={py(lo + f * (hi - lo))} y2={py(lo + f * (hi - lo))} stroke="#1e293b" />
            <text x={L - 8} y={py(lo + f * (hi - lo)) + 4} textAnchor="end" fontSize="11" fill="#64748b">{fmt(lo + f * (hi - lo))}</text>
            <text x={px(x.min + f * (x.max - x.min))} y={H - B + 16} textAnchor="middle" fontSize="11" fill="#64748b">{fmt(x.min + f * (x.max - x.min))}</text>
          </g>
        ))}
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="#94a3b8">{x.label}{x.unit && ` (${x.unit})`}</text>
        <path d={path} fill="none" stroke="#f97316" strokeWidth="2.5" />
        {typeof value === 'number' && Number.isFinite(value) && (
          <g>
            <line x1={px(values[key])} x2={px(values[key])} y1={T} y2={H - B} stroke="#475569" strokeDasharray="4 4" />
            <circle cx={px(values[key])} cy={py(value)} r="5" fill="#fbbf24" />
          </g>
        )}
      </svg>
      {unit && <div className="text-xs text-slate-600">Vertical axis in {unit}</div>}
    </figure>
  );
}

export default function FormulaLab({ spec }: { spec: FormulaSpec }) {
  const defaults = useMemo<Values>(() => Object.fromEntries(spec.params.map(p => [p.key, p.value])), [spec]);
  const [values, setValues] = useState<Values>(defaults);
  const [readings, setReadings] = useState<Values[]>([]);
  const results = spec.calc(values);
  const [gx, gy] = spec.graph;
  const xParam = spec.params.find(p => p.key === gx)!;
  const yName = results[gy]?.[0] ?? results[0][0];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
        {spec.params.map(p => (
          <label key={p.key} className="block">
            <span className="flex justify-between text-xs text-slate-400 mb-1">
              <span>{p.label}</span>
              <span className="font-mono text-orange-300">{fmt(values[p.key])} {p.unit}</span>
            </span>
            <input type="range" min={p.min} max={p.max} step={p.step} value={values[p.key]} className="w-full accent-orange-500"
              onChange={e => setValues(v => ({ ...v, [p.key]: Number(e.target.value) }))} />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3" aria-live="polite">
        {results.map(([label, value, unit]) => (
          <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-center min-w-0">
            <div className="font-bold text-lg text-white font-mono break-words">{fmt(value)} <span className="text-xs text-slate-500">{unit}</span></div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <Graph spec={spec} values={values} />

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setReadings(r => [...r, values])} className="px-4 py-1.5 text-sm font-semibold rounded-lg bg-orange-500 hover:bg-orange-400 text-white">Record reading</button>
        <button onClick={() => { setValues(defaults); setReadings([]); }} className="px-4 py-1.5 text-sm rounded-lg border border-slate-700 text-slate-400 hover:text-white">Reset</button>
      </div>

      {readings.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-slate-300">
            <thead><tr className="text-slate-500 text-left"><th className="py-1 pr-4">#</th><th className="pr-4">{xParam.label} {xParam.unit && `(${xParam.unit})`}</th><th>{yName}</th></tr></thead>
            <tbody>
              {readings.map((r, i) => {
                const y = spec.calc(r)[gy] ?? spec.calc(r)[0];
                return <tr key={i} className="border-t border-slate-800 font-mono"><td className="py-1 pr-4">{i + 1}</td><td className="pr-4">{fmt(r[gx])}</td><td>{fmt(y[1])} {y[2]}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}

      <LabReport
        labTitle={spec.title}
        aim={spec.aim}
        theory={spec.theory}
        variables={[{ name: 'Independent', desc: xParam.label }, { name: 'Dependent', desc: yName }]}
        observations={[
          ...spec.params.map(p => ({ label: p.label, value: fmt(values[p.key]), unit: p.unit })),
          ...results.map(([label, value, unit]) => ({ label, value: fmt(value), unit })),
          ...readings.map((r, i) => ({ label: `Reading ${i + 1} at ${fmt(r[gx])} ${xParam.unit}`, value: fmt((spec.calc(r)[gy] ?? spec.calc(r)[0])[1]) })),
        ]}
        conclusion={`With the settings above, ${results[0][0].toLowerCase()} is ${fmt(results[0][1])} ${results[0][2]}.`}
      />
    </div>
  );
}
