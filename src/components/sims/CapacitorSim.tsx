import { useEffect, useRef, useState } from 'react';
import LabReport from '@/components/LabReport';

export default function CapacitorSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const tRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const [mode, setMode] = useState<'charge' | 'discharge'>('charge');
  const [R, setR] = useState(1000); // ohms
  const [C, setC] = useState(100); // microfarads
  const [V0, setV0] = useState(9); // volts
  const [running, setRunning] = useState(false);
  const [cvZoom, setCvZoom] = useState(1);
  const historyRef = useRef<{ t: number; v: number }[]>([]);

  const tau = R * C * 1e-6; // seconds

  const reset = () => {
    startRef.current = null;
    historyRef.current = [];
    setRunning(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 400, H = canvas.offsetHeight || 240;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }

    const animate = (ts: number) => {
      if (!running) { rafRef.current = requestAnimationFrame(animate); return; }
      if (!startRef.current) startRef.current = ts;
      const elapsed = (ts - startRef.current) / 1000;

      const vCharge = V0 * (1 - Math.exp(-elapsed / tau));
      const vDischarge = V0 * Math.exp(-elapsed / tau);
      const v = mode === 'charge' ? vCharge : vDischarge;
      const i = mode === 'charge' ? (V0 - v) / R : v / R;

      const last = historyRef.current[historyRef.current.length - 1];
      if (elapsed <= 6 * tau && (!last || elapsed - last.t >= tau / 100)) historyRef.current.push({ t: elapsed, v });

      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;

      // Battery
      const batX = 50, batY = cy - 30;
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(batX, cy - 50); ctx.lineTo(batX, cy + 50); ctx.stroke();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(batX - 12, batY + 5); ctx.lineTo(batX + 12, batY + 5); ctx.stroke(); // +
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(batX - 7, batY + 20); ctx.lineTo(batX + 7, batY + 20); ctx.stroke(); // -
      ctx.fillStyle = '#fbbf24'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`${V0}V`, batX, cy + 65);

      // Resistor
      const resY = cy - 70;
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 50, resY); ctx.lineTo(cx + 50, resY); ctx.stroke();
      const resW = 60, resH = 16;
      ctx.fillStyle = '#1e3a2a'; ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.5;
      ctx.fillRect(cx - resW / 2, resY - resH / 2, resW, resH);
      ctx.strokeRect(cx - resW / 2, resY - resH / 2, resW, resH);
      ctx.fillStyle = '#f97316'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`${R >= 1000 ? (R / 1000).toFixed(1) + 'kΩ' : R + 'Ω'}`, cx, resY - resH / 2 - 5);

      // Capacitor plates
      const capX = W - 70, capH = 60;
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(capX - 5, cy - capH / 2); ctx.lineTo(capX - 5, cy + capH / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(capX + 5, cy - capH / 2); ctx.lineTo(capX + 5, cy + capH / 2); ctx.stroke();
      ctx.fillStyle = '#60a5fa'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`${C}μF`, capX, cy + capH / 2 + 15);

      // Charge fill on plates
      const chargeLevel = v / V0;
      ctx.fillStyle = `rgba(96,165,250,${chargeLevel * 0.6})`;
      ctx.fillRect(capX - 5, cy - capH / 2 + (1 - chargeLevel) * capH, 2, chargeLevel * capH);
      ctx.fillRect(capX + 3, cy - capH / 2 + (1 - chargeLevel) * capH, 2, chargeLevel * capH);

      // Wires
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      // top wire
      ctx.beginPath(); ctx.moveTo(batX, cy - 50); ctx.lineTo(batX, resY); ctx.lineTo(cx - 50, resY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 50, resY); ctx.lineTo(capX - 5, resY); ctx.lineTo(capX - 5, cy - capH / 2); ctx.stroke();
      // bottom wire
      ctx.beginPath(); ctx.moveTo(batX, cy + 50); ctx.lineTo(batX, cy + 50); ctx.lineTo(capX + 5, cy + 50); ctx.lineTo(capX + 5, cy + capH / 2); ctx.stroke();

      // Switch
      const switchX = cx - 80, switchY = cy + 50;
      const switchOpen = !running;
      ctx.strokeStyle = switchOpen ? '#f87171' : '#4ade80'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(switchX - 15, switchY); ctx.lineTo(switchX + 15, switchY + (switchOpen ? -15 : 0)); ctx.stroke();
      ctx.fillStyle = switchOpen ? '#f87171' : '#4ade80'; ctx.beginPath(); ctx.arc(switchX - 15, switchY, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(switchX + 15, switchY, 3, 0, Math.PI * 2); ctx.fill();

      // Indicators
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`V_C = ${v.toFixed(2)} V`, cx, 20);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui';
      ctx.fillText(`I = ${(i * 1000).toFixed(2)} mA`, cx, 36);

      // Current arrow on wire (top)
      if (running && i > 0.0001) {
        const arrowX = cx - 20, arrowY = resY;
        const dir = mode === 'charge' ? 1 : -1;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(arrowX + dir * 10, arrowY); ctx.lineTo(arrowX - dir * 5, arrowY - 6); ctx.lineTo(arrowX - dir * 5, arrowY + 6); ctx.closePath(); ctx.fill();
      }

      // Graph
      const gc = graphRef.current; if (!gc) { rafRef.current = requestAnimationFrame(animate); return; }
      const gW2 = gc.offsetWidth || 300, gH2 = gc.offsetHeight || 240;
      if (gc.width !== gW2 * dpr) { gc.width = gW2 * dpr; gc.height = gH2 * dpr; }
      const gCtx = gc.getContext('2d')!;
      gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gCtx.clearRect(0, 0, gW2, gH2);
      const pad = { l: 45, r: 15, t: 25, b: 35 };
      const gW = gW2 - pad.l - pad.r, gH = gH2 - pad.t - pad.b;
      const maxT = 6 * tau;

      gCtx.strokeStyle = '#1e2d47'; gCtx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const y = pad.t + gH - (i / 5) * gH;
        gCtx.beginPath(); gCtx.moveTo(pad.l, y); gCtx.lineTo(pad.l + gW, y); gCtx.stroke();
        gCtx.fillStyle = '#475569'; gCtx.font = '9px system-ui'; gCtx.textAlign = 'right';
        gCtx.fillText(`${(i * V0 / 5).toFixed(1)}`, pad.l - 3, y + 3);
      }
      gCtx.strokeStyle = '#475569'; gCtx.lineWidth = 1.5;
      gCtx.beginPath(); gCtx.moveTo(pad.l, pad.t); gCtx.lineTo(pad.l, pad.t + gH); gCtx.lineTo(pad.l + gW, pad.t + gH); gCtx.stroke();

      // Theoretical curve
      const steps = 100;
      gCtx.strokeStyle = '#475569'; gCtx.lineWidth = 1; gCtx.setLineDash([3, 3]);
      gCtx.beginPath();
      for (let k = 0; k <= steps; k++) {
        const t2 = (k / steps) * maxT;
        const th = mode === 'charge' ? V0 * (1 - Math.exp(-t2 / tau)) : V0 * Math.exp(-t2 / tau);
        const px = pad.l + (t2 / maxT) * gW;
        const py = pad.t + gH - (th / V0) * gH;
        k === 0 ? gCtx.moveTo(px, py) : gCtx.lineTo(px, py);
      }
      gCtx.stroke(); gCtx.setLineDash([]);

      // Actual trace
      gCtx.strokeStyle = '#60a5fa'; gCtx.lineWidth = 2;
      gCtx.beginPath();
      historyRef.current.forEach((pt, idx) => {
        const px = pad.l + (pt.t / maxT) * gW;
        const py = pad.t + gH - (pt.v / V0) * gH;
        idx === 0 ? gCtx.moveTo(px, py) : gCtx.lineTo(px, py);
      });
      gCtx.stroke();

      // τ marker
      const tauX = pad.l + (tau / maxT) * gW;
      if (tauX < pad.l + gW) {
        const tauV = mode === 'charge' ? V0 * (1 - Math.exp(-1)) : V0 * Math.exp(-1);
        const tauY = pad.t + gH - (tauV / V0) * gH;
        gCtx.strokeStyle = '#f97316'; gCtx.lineWidth = 1; gCtx.setLineDash([3, 3]);
        gCtx.beginPath(); gCtx.moveTo(tauX, pad.t + gH); gCtx.lineTo(tauX, tauY); gCtx.stroke();
        gCtx.beginPath(); gCtx.moveTo(pad.l, tauY); gCtx.lineTo(tauX, tauY); gCtx.stroke();
        gCtx.setLineDash([]);
        gCtx.fillStyle = '#f97316'; gCtx.font = '10px system-ui'; gCtx.textAlign = 'center';
        gCtx.fillText('τ', tauX, pad.t + gH + 12);
      }

      gCtx.fillStyle = '#94a3b8'; gCtx.font = '11px system-ui'; gCtx.textAlign = 'center';
      gCtx.fillText('Time (s) →', pad.l + gW / 2, gH2 - 5);
      gCtx.save(); gCtx.translate(12, pad.t + gH / 2); gCtx.rotate(-Math.PI / 2);
      gCtx.fillText('Voltage (V)', 0, 0); gCtx.restore();
      gCtx.fillStyle = '#60a5fa'; gCtx.font = 'bold 11px system-ui'; gCtx.textAlign = 'center';
      gCtx.fillText(mode === 'charge' ? 'Capacitor Charging' : 'Capacitor Discharging', pad.l + gW / 2, pad.t - 8);

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running, mode, R, C, V0, tau]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        {(['charge', 'discharge'] as const).map(m => (
          <button key={m} onClick={() => { setMode(m); reset(); }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border capitalize transition-colors ${mode === m ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {m}
          </button>
        ))}
        <button onClick={() => { if (running) reset(); else setRunning(true); }}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${running ? 'bg-red-500/20 border-red-500/50 text-red-300' : 'bg-green-500/20 border-green-500/50 text-green-300'}`}>
          {running ? '⏹ Reset' : '▶ Start'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
          <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
            <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
            <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
            <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
          </div>
        </div>
        <div className="rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={graphRef} className="w-full h-full" style={{ display: 'block' }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Resistance R', val: R, set: setR, min: 100, max: 10000, step: 100, fmt: (v: number) => v >= 1000 ? (v/1000).toFixed(1)+'kΩ' : v+'Ω', color: '#f97316' },
          { label: 'Capacitance C', val: C, set: setC, min: 10, max: 1000, step: 10, fmt: (v: number) => v+'μF', color: '#60a5fa' },
          { label: 'Supply Voltage', val: V0, set: setV0, min: 1, max: 20, step: 1, fmt: (v: number) => v+'V', color: '#fbbf24' },
        ].map(({ label, val, set, min, max, step, fmt, color }) => (
          <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">{label}</span>
              <span className="font-mono font-bold" style={{ color }}>{fmt(val)}</span>
            </div>
            <input type="range" min={min} max={max} step={step} value={val} onChange={e => { set(+e.target.value); reset(); }} className="w-full" style={{ accentColor: color }} />
          </div>
        ))}
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400 flex flex-wrap gap-6">
        <span><span className="text-blue-300 font-mono">τ = RC = {tau.toFixed(3)} s</span></span>
        <span>V(t) = V₀ × (1 − e^(−t/τ))</span>
        <span>At t=τ: V = {(V0 * (mode === 'charge' ? 0.632 : 0.368)).toFixed(2)} V ({mode === 'charge' ? '63.2' : '36.8'}% of V₀)</span>
      </div>

      <LabReport
        labTitle="RC Circuit"
        aim="To study the charging and discharging of a capacitor through a resistor."
        theory="The time constant is τ = RC. Charging: V = V0(1 − e^(−t/τ)). Discharging: V = V0 e^(−t/τ)."
        apparatus={['Capacitor', 'Resistor', 'DC supply', 'Voltmeter', 'Stopwatch']}
        observations={[
          { label: 'Mode', value: mode },
          { label: 'Resistance', value: R, unit: 'Ω' },
          { label: 'Capacitance', value: C, unit: 'μF' },
          { label: 'Supply voltage', value: V0, unit: 'V' },
          { label: 'Time constant τ', value: tau.toFixed(3), unit: 's' },
          { label: 'Voltage after one τ', value: (V0 * (mode === 'charge' ? 1 - Math.exp(-1) : Math.exp(-1))).toFixed(2), unit: 'V' },
        ]}
        conclusion="After one time constant a capacitor has covered about 63% of the change."
      />
    </div>
  );
}
