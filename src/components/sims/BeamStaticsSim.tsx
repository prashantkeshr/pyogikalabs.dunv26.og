import { useState } from 'react';
import LabReport from '@/components/LabReport';
import { solveBeam, type Support } from '@/lib/beam';

const W = 720, LEFT = 60, RIGHT = 660;

export default function BeamStaticsSim() {
  const [support, setSupport] = useState<Support>('simple');
  const [L, setL] = useState(10);
  const [P, setP] = useState(20);
  const [aFrac, setAFrac] = useState(0.4);
  const [w, setW] = useState(2);

  const a = +(aFrac * L).toFixed(2);
  const b = solveBeam(support, L, P, a, w);
  const x = (m: number) => LEFT + (m / L) * (RIGHT - LEFT);

  const diagram = (title: string, unit: string, f: (m: number) => number, peak: { x: number; value: number }, color: string) => {
    const scale = 55 / Math.max(1e-6, Math.abs(peak.value));
    const y = (v: number) => 85 - v * scale;
    const line = b.xs.map(m => `L${x(m)},${y(f(m))}`).join(' ');
    return (
      <svg viewBox={`0 0 ${W} 170`} className="w-full rounded-xl bg-[#070d1e] border border-slate-800" role="img" aria-label={title}>
        <path d={`M${x(0)},85 ${line} L${x(L)},85 Z`} fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2" />
        <line x1={LEFT} x2={RIGHT} y1="85" y2="85" stroke="#475569" />
        <text x="12" y="20" fill="#cbd5e1" fontSize="13">{title}</text>
        <circle cx={x(peak.x)} cy={y(peak.value)} r="4" fill="#fff" />
        <text x={W - 12} y="20" fill={color} fontSize="12" textAnchor="end">
          max {peak.value.toFixed(1)} {unit} at {peak.x.toFixed(2)} m
        </text>
      </svg>
    );
  };

  const reactions = support === 'simple'
    ? [{ label: 'Reaction at A', value: `${b.RA.toFixed(2)} kN` }, { label: 'Reaction at B', value: `${b.RB.toFixed(2)} kN` }]
    : [{ label: 'Wall reaction', value: `${b.RA.toFixed(2)} kN` }, { label: 'Fixing moment', value: `${b.MA.toFixed(2)} kN·m` }];

  const sliders = [
    { label: 'Span L', value: L, shown: `${L} m`, set: setL, min: 2, max: 20, step: 1 },
    { label: 'Point load P', value: P, shown: `${P} kN`, set: setP, min: 0, max: 50, step: 1 },
    { label: 'Load position a', value: aFrac, shown: `${a} m`, set: setAFrac, min: 0, max: 1, step: 0.05 },
    { label: 'Uniform load w', value: w, shown: `${w} kN/m`, set: setW, min: 0, max: 10, step: 0.5 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {([['simple', 'Simply supported'], ['cantilever', 'Cantilever']] as const).map(([id, label]) => (
          <button key={id} onClick={() => setSupport(id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${support === id ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} 170`} className="w-full rounded-xl bg-[#070d1e] border border-slate-800" role="img" aria-label="Loaded beam">
        {w > 0 && (
          <g stroke="#a78bfa" strokeWidth="1.5">
            <line x1={LEFT} x2={RIGHT} y1="62" y2="62" />
            {Array.from({ length: 25 }, (_, i) => LEFT + i * 25).map(px => <path key={px} d={`M${px},62 V88 l-3,-6 M${px},88 l3,-6`} fill="none" />)}
            <text x={RIGHT + 6} y="66" fill="#a78bfa" stroke="none" fontSize="12">{w} kN/m</text>
          </g>
        )}
        <rect x={LEFT} y="90" width={RIGHT - LEFT} height="14" rx="2" fill="#94a3b8" />
        {P > 0 && (
          <g>
            <path d={`M${x(a)},22 V88 l-6,-11 M${x(a)},88 l6,-11`} stroke="#f97316" strokeWidth="3" fill="none" />
            <text x={x(a)} y="16" fill="#f97316" fontSize="13" textAnchor="middle">{P} kN</text>
          </g>
        )}
        {support === 'simple' ? (
          <g fill="#34d399">
            <path d={`M${LEFT},104 l-13,22 h26 Z`} />
            <path d={`M${RIGHT},104 l-13,16 h26 Z`} />
            <circle cx={RIGHT - 7} cy="125" r="4" /><circle cx={RIGHT + 7} cy="125" r="4" />
            <text x={LEFT} y="148" fontSize="13" textAnchor="middle">A ↑ {b.RA.toFixed(1)} kN</text>
            <text x={RIGHT} y="148" fontSize="13" textAnchor="middle">B ↑ {b.RB.toFixed(1)} kN</text>
          </g>
        ) : (
          <g>
            <rect x={LEFT - 18} y="55" width="18" height="84" fill="#34d399" />
            <text x={LEFT} y="158" fill="#34d399" fontSize="13">↑ {b.RA.toFixed(1)} kN · {b.MA.toFixed(1)} kN·m</text>
          </g>
        )}
      </svg>

      {diagram('Shear force (kN)', 'kN', b.shear, b.maxShear, '#60a5fa')}
      {diagram('Bending moment (kN·m)', 'kN·m', b.moment, b.maxMoment, '#fb923c')}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {sliders.map(s => (
          <label key={s.label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 block">
            <span className="flex justify-between text-sm mb-2 text-slate-400">{s.label}<span className="font-mono text-white">{s.shown}</span></span>
            <input type="range" className="w-full" min={s.min} max={s.max} step={s.step} value={s.value} onChange={e => s.set(+e.target.value)} />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
        {[...reactions,
          { label: 'Max shear force', value: `${Math.abs(b.maxShear.value).toFixed(2)} kN` },
          { label: 'Max bending moment', value: `${Math.abs(b.maxMoment.value).toFixed(2)} kN·m` },
        ].map(r => (
          <div key={r.label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            <div className="text-lg font-bold text-white">{r.value}</div>
            <div className="text-xs text-slate-500 mt-1">{r.label}</div>
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-slate-500 font-mono">Equilibrium: ΣF = 0 and ΣM = 0</p>

      <LabReport
        labTitle="Beam Statics"
        aim="To find the support reactions of a loaded beam and draw its shear force and bending moment diagrams."
        theory="A beam at rest satisfies ΣF = 0 and ΣM = 0. The shear force at a section is the sum of vertical forces on one side of it, and dM/dx = V, so the bending moment is greatest where the shear force changes sign or at a fixed end."
        apparatus={['Beam', support === 'simple' ? 'Pin and roller supports' : 'Fixed wall support', 'Point load', 'Uniformly distributed load']}
        variables={[{ name: 'Independent', desc: 'Loads, load position and span' }, { name: 'Dependent', desc: 'Reactions, shear force and bending moment' }]}
        observations={[
          { label: 'Span', value: L, unit: 'm' },
          { label: 'Point load', value: `${P} kN at ${a} m` },
          { label: 'Uniform load', value: w, unit: 'kN/m' },
          ...reactions,
          { label: 'Max bending moment', value: `${Math.abs(b.maxMoment.value).toFixed(2)} kN·m at ${b.maxMoment.x.toFixed(2)} m` },
        ]}
        conclusion="The reactions balance the applied loads and moments, and the largest bending moment marks the section most likely to fail."
      />
    </div>
  );
}
