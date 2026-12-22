import { useEffect, useState } from 'react';
import LabReport from '@/components/LabReport';
import { solve, type Process } from '@/lib/thermo';

const PROCESSES: { id: Process; label: string; rule: string; note: string }[] = [
  { id: 'isothermal', label: 'Isothermal', rule: 'T constant', note: 'Temperature stays fixed, so ΔU = 0 and all heat becomes work.' },
  { id: 'isobaric',   label: 'Isobaric',   rule: 'P constant', note: 'Pressure stays fixed, so work is the rectangle P·ΔV.' },
  { id: 'isochoric',  label: 'Isochoric',  rule: 'V constant', note: 'The piston cannot move, so W = 0 and all heat changes internal energy.' },
  { id: 'adiabatic',  label: 'Adiabatic',  rule: 'Q = 0',      note: 'No heat crosses the walls, so work is paid for by internal energy.' },
];

const W = 420, H = 300, PAD = 44;

export default function ThermodynamicsSim() {
  const [process, setProcess] = useState<Process>('isothermal');
  const [T1, setT1] = useState(300);
  const [V1, setV1] = useState(20);
  const [ratio, setRatio] = useState(2);
  const [dof, setDof] = useState<3 | 5>(3);
  const [t, setT] = useState(1);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 2000);
      setT(k);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [run, process, T1, V1, ratio, dof]);

  const s = solve(process, T1, V1, ratio, dof);
  const at = (k: number) => {
    const V = s.V1 + (s.V2 - s.V1) * k;
    const P = process === 'isochoric' ? s.P1 + (s.P2 - s.P1) * k : s.pressureAt(V);
    return { V, P, T: (P * V) / 8.314 };
  };
  const path = Array.from({ length: 61 }, (_, i) => at(i / 60));
  const now = at(t);

  const vMax = Math.max(s.V1, s.V2) * 1.15;
  const pMax = Math.max(s.P1, s.P2) * 1.15;
  const x = (V: number) => PAD + (V / vMax) * (W - PAD - 12);
  const y = (P: number) => H - PAD - (P / pMax) * (H - PAD - 16);
  const line = path.map((q, i) => `${i ? 'L' : 'M'}${x(q.V)},${y(q.P)}`).join(' ');
  const area = `${line} L${x(s.V2)},${y(0)} L${x(s.V1)},${y(0)} Z`;

  const pistonX = 30 + (now.V / vMax) * 340;
  const heat = Math.min(1, Math.max(0, (now.T - 100) / 900));
  const gas = `hsl(${220 - heat * 210}, 75%, 58%)`;
  const current = PROCESSES.find(p => p.id === process)!;
  const fmt = (n: number) => (Math.abs(n) < 0.5 ? '0' : n.toFixed(0));

  const sliders = [
    { label: 'Start temperature T₁', value: T1, set: setT1, min: 200, max: 600, step: 10, unit: 'K' },
    { label: 'Start volume V₁', value: V1, set: setV1, min: 5, max: 50, step: 1, unit: 'L' },
    { label: process === 'isochoric' ? 'Temperature ratio T₂/T₁' : 'Volume ratio V₂/V₁', value: ratio, set: setRatio, min: 0.5, max: 3, step: 0.1, unit: '×' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PROCESSES.map(p => (
          <button key={p.id} onClick={() => setProcess(p.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${process === p.id ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {p.label} <span className="text-xs opacity-60 ml-1">{p.rule}</span>
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl bg-[#070d1e] border border-slate-800" role="img" aria-label="Pressure volume diagram">
          <path d={area} fill="#60a5fa" opacity={process === 'isochoric' ? 0 : 0.18} />
          <path d={`M${PAD},12 V${H - PAD} H${W - 8}`} fill="none" stroke="#475569" />
          <path d={line} fill="none" stroke="#60a5fa" strokeWidth="3" />
          <circle cx={x(s.V1)} cy={y(s.P1)} r="5" fill="#34d399" />
          <circle cx={x(s.V2)} cy={y(s.P2)} r="5" fill="#f87171" />
          <circle cx={x(now.V)} cy={y(now.P)} r="7" fill="#fff" stroke="#fbbf24" strokeWidth="3" />
          <text x={x(s.V1) + 8} y={y(s.P1) - 8} fill="#34d399" fontSize="13">1</text>
          <text x={x(s.V2) + 8} y={y(s.P2) - 8} fill="#f87171" fontSize="13">2</text>
          <text x={(W + PAD) / 2} y={H - 12} fill="#94a3b8" fontSize="12" textAnchor="middle">Volume (L)</text>
          <text transform={`translate(16 ${(H - PAD) / 2}) rotate(-90)`} fill="#94a3b8" fontSize="12" textAnchor="middle">Pressure (kPa)</text>
        </svg>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl bg-[#070d1e] border border-slate-800" role="img" aria-label="Gas in a cylinder">
          <rect x="30" y="70" width={pistonX - 30} height="150" fill={gas} opacity="0.3" />
          <path d="M390,70 H30 V220 H390" fill="none" stroke="#64748b" strokeWidth="4" />
          <rect x={pistonX} y="72" width="12" height="146" fill="#cbd5e1" />
          <rect x={pistonX + 12} y="140" width="60" height="10" fill="#64748b" />
          {Array.from({ length: 28 }, (_, i) => (
            <circle key={i} r="4" fill={gas}
              cx={38 + ((i * 0.618 + t * (0.5 + heat) * ((i % 3) + 1)) % 1) * Math.max(1, pistonX - 46)}
              cy={80 + ((i * 0.377 + t * (0.3 + heat) * ((i % 5) + 1)) % 1) * 130} />
          ))}
          <text x={W / 2} y="45" fill="#e2e8f0" fontSize="15" textAnchor="middle">
            {now.P.toFixed(0)} kPa · {now.V.toFixed(1)} L · {now.T.toFixed(0)} K
          </text>
          <text x={W / 2} y="255" fill="#94a3b8" fontSize="12" textAnchor="middle">
            {Math.abs(s.W) < 0.5 ? 'no work done' : s.W > 0 ? 'gas expands and does work' : 'surroundings compress the gas'}
          </text>
          <text x={W / 2} y="275" fill="#94a3b8" fontSize="12" textAnchor="middle">
            {Math.abs(s.Q) < 0.5 ? 'no heat flow' : s.Q > 0 ? 'heat flows in' : 'heat flows out'}
          </text>
        </svg>
      </div>

      <p className="text-sm text-slate-400">{current.note}</p>

      <div className="flex flex-wrap gap-2 items-center">
        {([[3, 'Monatomic (γ = 1.67)'], [5, 'Diatomic (γ = 1.40)']] as const).map(([value, label]) => (
          <button key={value} onClick={() => setDof(value)}
            className={`px-3 py-1 rounded-full text-xs border ${dof === value ? 'border-orange-500/50 bg-orange-500/20 text-orange-300' : 'border-slate-700 text-slate-400'}`}>
            {label}
          </button>
        ))}
        <button onClick={() => setRun(r => r + 1)} className="ml-auto px-3 py-1 rounded-lg text-sm border border-slate-700 text-slate-300 hover:text-white">↻ Replay</button>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        {sliders.map(sl => (
          <label key={sl.label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 block">
            <span className="flex justify-between text-sm mb-2 text-slate-400">
              {sl.label}<span className="font-mono text-white">{sl.value} {sl.unit}</span>
            </span>
            <input type="range" className="w-full" min={sl.min} max={sl.max} step={sl.step} value={sl.value} onChange={e => sl.set(+e.target.value)} />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'Heat added Q', value: s.Q, color: '#f97316' },
          { label: 'Work done by gas W', value: s.W, color: '#60a5fa' },
          { label: 'Internal energy ΔU', value: s.dU, color: '#34d399' },
        ].map(r => (
          <div key={r.label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            <div className="text-xl font-bold" style={{ color: r.color }}>{fmt(r.value)} J</div>
            <div className="text-xs text-slate-500 mt-1">{r.label}</div>
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-slate-500 font-mono">First law: Q = ΔU + W (1 mol of ideal gas)</p>

      <LabReport
        labTitle="Thermodynamic Processes"
        aim="To compare heat, work and internal energy change for isothermal, isobaric, isochoric and adiabatic processes of an ideal gas."
        theory="The first law of thermodynamics states Q = ΔU + W. For an ideal gas PV = nRT and ΔU = nCvΔT. The work done by the gas is the area under the P-V curve. In an adiabatic process PV^γ is constant."
        apparatus={['Cylinder with movable piston', '1 mol of ideal gas', 'Pressure gauge', 'Thermometer']}
        variables={[{ name: 'Independent', desc: 'Process type and final volume or temperature' }, { name: 'Dependent', desc: 'Q, W and ΔU' }, { name: 'Controlled', desc: 'Amount of gas and initial state' }]}
        observations={[
          { label: 'Process', value: current.label },
          { label: 'Initial state', value: `${s.P1.toFixed(1)} kPa, ${s.V1} L, ${T1} K` },
          { label: 'Final state', value: `${s.P2.toFixed(1)} kPa, ${s.V2.toFixed(1)} L, ${s.T2.toFixed(0)} K` },
          { label: 'Heat added Q', value: fmt(s.Q), unit: 'J' },
          { label: 'Work done W', value: fmt(s.W), unit: 'J' },
          { label: 'ΔU', value: fmt(s.dU), unit: 'J' },
        ]}
        conclusion={`${current.note} The values satisfy Q = ΔU + W.`}
      />
    </div>
  );
}
