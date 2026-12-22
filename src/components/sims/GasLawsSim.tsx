import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

type GasLaw = 'boyle' | 'charles' | 'gay-lussac' | 'combined';

interface Particle { x: number; y: number; vx: number; vy: number; }

export default function GasLawsSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const [law, setLaw] = useState<GasLaw>('boyle');
  const [pressure, setPressure] = useState(1); // atm
  const [temperature, setTemperature] = useState(300); // K
  const [volume, setVolume] = useState(1); // L (normalized)
  const [cvZoom, setCvZoom] = useState(1);

  // Fixed values for each law
  const R = 0.082; // L·atm/mol·K
  const n = 1 / (R * 300); // moles: 1 L of gas at 300 K and 1 atm

  const computeDerived = useCallback(() => {
    if (law === 'boyle') {
      // T fixed, PV = const → V = nRT/P
      return { v: (n * R * temperature) / pressure, p: pressure, t: temperature };
    } else if (law === 'charles') {
      // P fixed → V/T = const → V = P * something * T
      return { v: (n * R * temperature) / pressure, p: pressure, t: temperature };
    } else if (law === 'gay-lussac') {
      // V fixed, P/T = const → P = P0 * T / T0
      return { v: volume, p: (n * R * temperature) / volume, t: temperature };
    } else {
      return { v: (n * R * temperature) / pressure, p: pressure, t: temperature };
    }
  }, [law, pressure, temperature, volume]);

  const { v, p, t } = computeDerived();
  const containerH_frac = Math.min(0.9, Math.max(0.1, v / 3)); // normalize for display

  const initParticles = useCallback(() => {
    particlesRef.current = Array.from({ length: 30 }, () => ({
      x: Math.random() * 0.9 + 0.05,
      y: Math.random() * containerH_frac * 0.9,
      vx: (Math.random() - 0.5) * 0.008,
      vy: (Math.random() - 0.5) * 0.008,
    }));
  }, [containerH_frac]);

  useEffect(() => { initParticles(); }, [law]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 400, H = canvas.offsetHeight || 300;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }

    const speedMult = Math.sqrt(temperature / 300);
    const containerBottom = H * 0.9;
    const containerTop = containerBottom - containerH_frac * H * 0.75;

    const animate = () => {
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Container walls
      const cLeft = W * 0.15, cRight = W * 0.85;
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cLeft, containerTop); ctx.lineTo(cLeft, containerBottom);
      ctx.lineTo(cRight, containerBottom); ctx.lineTo(cRight, containerTop);
      ctx.stroke();

      // Piston
      const pistonColor = `hsl(${200 + pressure * 20}, 70%, 60%)`;
      ctx.fillStyle = pistonColor + '33';
      ctx.fillRect(cLeft, containerTop, cRight - cLeft, 12);
      ctx.strokeStyle = pistonColor; ctx.lineWidth = 2;
      ctx.strokeRect(cLeft, containerTop, cRight - cLeft, 12);
      ctx.fillStyle = pistonColor; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`P = ${pressure.toFixed(2)} atm`, W / 2, containerTop + 10);

      // Gas fill
      const gasGrad = ctx.createLinearGradient(cLeft, containerTop, cLeft, containerBottom);
      const gasAlpha = Math.min(0.3, 0.05 + pressure * 0.08);
      gasGrad.addColorStop(0, `rgba(96,165,250,${gasAlpha})`);
      gasGrad.addColorStop(1, `rgba(96,165,250,${gasAlpha * 1.5})`);
      ctx.fillStyle = gasGrad;
      ctx.fillRect(cLeft, containerTop + 12, cRight - cLeft, containerBottom - containerTop - 12);

      // Particles
      for (const p of particlesRef.current) {
        p.x += p.vx * speedMult;
        p.y += p.vy * speedMult;
        // Bounce off walls
        const pxAbs = cLeft + p.x * (cRight - cLeft);
        const pyAbs = containerTop + 12 + p.y / containerH_frac * (containerBottom - containerTop - 12);

        if (p.x < 0.02) { p.x = 0.02; p.vx = Math.abs(p.vx); }
        if (p.x > 0.98) { p.x = 0.98; p.vx = -Math.abs(p.vx); }
        if (p.y < 0.02) { p.y = 0.02; p.vy = Math.abs(p.vy); }
        if (p.y > containerH_frac * 0.95) { p.y = containerH_frac * 0.95; p.vy = -Math.abs(p.vy); }

        const drawX = cLeft + p.x * (cRight - cLeft);
        const drawY = containerTop + 12 + (p.y / containerH_frac) * (containerBottom - containerTop - 12);

        const temp_color = temperature > 500 ? '#f87171' : temperature > 300 ? '#fbbf24' : '#60a5fa';
        ctx.beginPath(); ctx.arc(drawX, drawY, 5, 0, Math.PI * 2);
        ctx.fillStyle = temp_color; ctx.fill();
        // velocity trail
        ctx.strokeStyle = temp_color + '66'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(drawX, drawY); ctx.lineTo(drawX - p.vx * 400, drawY - p.vy * 400); ctx.stroke();
      }

      // Labels
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`V = ${v.toFixed(2)} L`, W / 2, containerBottom + 18);
      ctx.fillText(`T = ${temperature} K`, W / 2, containerBottom + 32);

      // Height annotation
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(cLeft - 15, containerTop); ctx.lineTo(cLeft - 15, containerBottom); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#64748b'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
      ctx.save(); ctx.translate(cLeft - 18, (containerTop + containerBottom) / 2);
      ctx.rotate(-Math.PI / 2); ctx.fillText(`Volume ∝ ${v.toFixed(2)}`, 0, 0); ctx.restore();

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [pressure, temperature, v, containerH_frac]);

  // Graph
  useEffect(() => {
    const canvas = graphRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 300, H = canvas.offsetHeight || 300;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // top of the y axis, in litres (or atm for Gay-Lussac)
    const yMax = law === 'charles' ? Math.max(3, Math.ceil(800 / (300 * pressure)))
      : law === 'gay-lussac' ? Math.max(3, Math.ceil(800 / (300 * volume)))
      : law === 'boyle' ? 5 : 6;
    const pad = { l: 45, r: 20, t: 25, b: 40 };
    const gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;

    ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + gH - (i / 5) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + gW, y); ctx.stroke();
      ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'right';
      ctx.fillText(`${((i * yMax) / 5).toFixed(1)}`, pad.l - 3, y + 3);
    }
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + gH); ctx.lineTo(pad.l + gW, pad.t + gH); ctx.stroke();

    if (law === 'boyle') {
      // P vs V hyperbola at fixed T
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      const pVals = Array.from({ length: 100 }, (_, i) => 0.1 + (i / 99) * 4.9);
      pVals.forEach((pv, i) => {
        const vv = (n * R * temperature) / pv;
        const px = pad.l + ((pv / 5) * gW);
        const py = pad.t + gH - Math.min(1, vv / yMax) * gH;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      });
      ctx.stroke();
      // Current point
      const cpx = pad.l + (pressure / 5) * gW;
      const cpy = pad.t + gH - Math.min(1, v / yMax) * gH;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cpx, cpy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Pressure (atm) →', pad.l + gW / 2, H - 5);
      ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText('Volume (L)', 0, 0); ctx.restore();
      ctx.fillStyle = '#60a5fa'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText("Boyle's Law: PV = const", pad.l + gW / 2, pad.t - 8);
    } else if (law === 'charles') {
      // V vs T straight line
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const tv = 100 + (i / 100) * 700;
        const vv = (n * R * tv) / pressure;
        const px = pad.l + ((tv - 100) / 700) * gW;
        const py = pad.t + gH - Math.min(1, vv / yMax) * gH;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      const cpx = pad.l + ((temperature - 100) / 700) * gW;
      const cpy = pad.t + gH - Math.min(1, v / yMax) * gH;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cpx, cpy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Temperature (K) →', pad.l + gW / 2, H - 5);
      ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText('Volume (L)', 0, 0); ctx.restore();
      ctx.fillStyle = '#4ade80'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText("Charles' Law: V/T = const", pad.l + gW / 2, pad.t - 8);
    } else if (law === 'gay-lussac') {
      // P vs T straight line
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const tv = 100 + (i / 100) * 700;
        const pv = (n * R * tv) / volume;
        const px = pad.l + ((tv - 100) / 700) * gW;
        const py = pad.t + gH - Math.min(1, pv / yMax) * gH;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      const cpx = pad.l + ((temperature - 100) / 700) * gW;
      const cpy = pad.t + gH - Math.min(1, p / yMax) * gH;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cpx, cpy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Temperature (K) →', pad.l + gW / 2, H - 5);
      ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText('Pressure (atm)', 0, 0); ctx.restore();
      ctx.fillStyle = '#f97316'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText("Gay-Lussac's: P/T = const", pad.l + gW / 2, pad.t - 8);
    } else {
      // 3D Combined — show PV/T = const line
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const pv = 0.5 + (i / 100) * 4;
        const vv = (n * R * temperature) / pv;
        const px = pad.l + ((pv / 4.5) * gW);
        const py = pad.t + gH - Math.min(1, vv / yMax) * gH;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#c084fc'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText("PV = nRT (Ideal Gas)", pad.l + gW / 2, pad.t - 8);
    }
  }, [law, pressure, temperature, v, volume]);

  const LAWS = [
    { id: 'boyle' as GasLaw, label: "Boyle's", formula: 'PV = k (T fixed)' },
    { id: 'charles' as GasLaw, label: "Charles'", formula: 'V/T = k (P fixed)' },
    { id: 'gay-lussac' as GasLaw, label: "Gay-Lussac's", formula: 'P/T = k (V fixed)' },
    { id: 'combined' as GasLaw, label: 'Combined', formula: 'PV = nRT' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {LAWS.map(l => (
          <button key={l.id} onClick={() => setLaw(l.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${law === l.id ? 'bg-orange-500/20 border-orange-500/50 text-orange-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {l.label} <span className="text-xs opacity-60 ml-1">{l.formula}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 300 }}>
          <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
          <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
            <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-orange-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
            <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-orange-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
            <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
          </div>
        </div>
        <div className="rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 300 }}>
          <canvas ref={graphRef} className="w-full h-full" style={{ display: 'block' }} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Pressure', val: p, set: setPressure, min: 0.1, max: 5, step: 0.1, unit: 'atm', color: '#60a5fa', disabled: law === 'charles' || law === 'gay-lussac' },
          { label: 'Temperature', val: temperature, set: setTemperature, min: 100, max: 800, step: 10, unit: 'K', color: '#f97316', disabled: law === 'boyle' },
          { label: 'Volume (reference)', val: volume, set: setVolume, min: 0.5, max: 4, step: 0.1, unit: 'L', color: '#4ade80', disabled: law !== 'gay-lussac' },
        ].map(({ label, val, set, min, max, step, unit, color, disabled }) => (
          <div key={label} className={`bg-slate-900/60 rounded-xl p-3 border ${disabled ? 'border-slate-800 opacity-40' : 'border-slate-700'}`}>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">{label} {disabled && <span className="text-xs text-slate-600">({label === 'Pressure' && law === 'gay-lussac' ? 'calculated' : 'fixed'})</span>}</span>
              <span className="font-mono" style={{ color }}>{val.toFixed(1)} {unit}</span>
            </div>
            <input type="range" min={min} max={max} step={step} value={val} onChange={e => set(+e.target.value)}
              className="w-full" style={{ accentColor: color }} disabled={disabled} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'P', val: p.toFixed(2) + ' atm', color: '#60a5fa' },
          { label: 'V', val: v.toFixed(3) + ' L', color: '#4ade80' },
          { label: 'T', val: temperature + ' K', color: '#f97316' },
        ].map(({ label, val, color }) => (
          <div key={label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            <div className="text-xl font-bold" style={{ color }}>{val}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <LabReport
        labTitle="Gas Laws"
        aim="To study how pressure, volume and temperature of a gas are related."
        theory="Boyle: PV constant at fixed T. Charles: V/T constant at fixed P. Gay-Lussac: P/T constant at fixed V. Together PV = nRT."
        apparatus={['Gas syringe', 'Pressure gauge', 'Water bath', 'Thermometer']}
        observations={[
          { label: 'Law studied', value: LAWS.find(l => l.id === law)!.label },
          { label: 'Pressure', value: p.toFixed(2), unit: 'atm' },
          { label: 'Volume', value: v.toFixed(2), unit: 'L' },
          { label: 'Temperature', value: temperature, unit: 'K' },
          { label: 'PV / T', value: ((p * v) / temperature).toFixed(3), unit: 'L·atm/K' },
        ]}
        conclusion="PV/T stays equal to nR for a fixed amount of ideal gas."
      />
    </div>
  );
}
