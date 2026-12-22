import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

export default function ReactionRatesSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const tRef = useRef(0);
  const plotDataRef = useRef<number[]>([]);
  const [conc, setConc] = useState(1.0);
  const [temp, setTemp] = useState(300);
  const [hasCatalyst, setHasCatalyst] = useState(false);
  const [running, setRunning] = useState(true);
  const [cvZoom, setCvZoom] = useState(1);

  const computeRate = useCallback((c: number, t: number, cat: boolean) => {
    // Arrhenius: k = A * exp(-Ea/RT)
    const A = 1e6;
    const Ea = cat ? 40000 : 70000; // J/mol, catalyst lowers Ea
    const R = 8.314;
    const k = A * Math.exp(-Ea / (R * t));
    return k * c * c; // second order: rate = k[A]²
  }, []);

  const rate = computeRate(conc, temp, hasCatalyst);

  // Maxwell-Boltzmann + container canvas
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 400, H = canvas.offsetHeight || 240;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const pad = { l: 40, r: 20, t: 20, b: 35 };
    const gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;

    // Maxwell-Boltzmann distribution
    const kB = 1.38e-23;
    const m = 4.65e-26; // N₂ mass approx
    const maxV = 3000;

    ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + gH - (i / 5) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + gW, y); ctx.stroke();
    }
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + gH); ctx.lineTo(pad.l + gW, pad.t + gH); ctx.stroke();

    const getF = (v: number, T: number) => {
      const fac = 4 * Math.PI * (m / (2 * Math.PI * kB * T)) ** 1.5;
      return fac * v * v * Math.exp(-m * v * v / (2 * kB * T));
    };

    // Find max for normalization
    let fmax = 0;
    for (let v = 0; v < maxV; v += 10) fmax = Math.max(fmax, getF(v, temp));

    // Draw curve at current temp
    ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let vi = 0; vi <= maxV; vi += 15) {
      const fv = getF(vi, temp) / fmax;
      const px = pad.l + (vi / maxV) * gW;
      const py = pad.t + gH - fv * gH;
      vi === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Draw comparison curve at 300 K in grey
    if (temp !== 300) {
      let fmax300 = 0;
      for (let v = 0; v < maxV; v += 10) fmax300 = Math.max(fmax300, getF(v, 300));
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let vi = 0; vi <= maxV; vi += 15) {
        const fv = getF(vi, 300) / fmax300;
        const px = pad.l + (vi / maxV) * gW;
        const py = pad.t + gH - fv * gH;
        vi === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#475569'; ctx.font = '10px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('300 K', pad.l + gW * 0.3, pad.t + gH * 0.3);
    }

    // Activation energy threshold
    const Ea = hasCatalyst ? 40000 : 70000;
    const activationV = Math.sqrt(2 * Ea / 6.022e23 / m); // speed whose kinetic energy equals Ea per molecule
    const eaX = pad.l + (activationV / maxV) * gW;
    ctx.strokeStyle = hasCatalyst ? '#4ade80' : '#f87171'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(eaX, pad.t); ctx.lineTo(eaX, pad.t + gH); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = hasCatalyst ? '#4ade80' : '#f87171'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`Ea${hasCatalyst ? ' (cat)' : ''}`, eaX, pad.t + 12);

    // Fill area beyond Ea
    ctx.beginPath();
    let started = false;
    for (let vi = activationV; vi <= maxV; vi += 15) {
      const fv = getF(vi, temp) / fmax;
      const px = pad.l + (vi / maxV) * gW;
      const py = pad.t + gH - fv * gH;
      if (!started) { ctx.moveTo(px, pad.t + gH); ctx.lineTo(px, py); started = true; }
      else ctx.lineTo(px, py);
    }
    ctx.lineTo(pad.l + gW, pad.t + gH); ctx.closePath();
    ctx.fillStyle = hasCatalyst ? 'rgba(74,222,128,0.15)' : 'rgba(248,113,113,0.1)';
    ctx.fill();

    ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Particle Speed →', pad.l + gW / 2, H - 5);
    ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('No. of Particles', 0, 0); ctx.restore();
    ctx.fillStyle = '#f97316'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`Maxwell-Boltzmann Distribution (${temp} K)`, pad.l + gW / 2, pad.t - 6);

  }, [temp, hasCatalyst]);

  // Rate vs concentration graph
  useEffect(() => {
    const canvas = graphRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 320, H = canvas.offsetHeight || 240;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const pad = { l: 45, r: 20, t: 25, b: 35 };
    const gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;

    ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + gH - (i / 5) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + gW, y); ctx.stroke();
    }
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + gH); ctx.lineTo(pad.l + gW, pad.t + gH); ctx.stroke();

    const maxRate = computeRate(2, temp, hasCatalyst);
    const drawCurve = (cat: boolean, color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let cv = 0; cv <= 2; cv += 0.02) {
        const rv = computeRate(cv, temp, cat);
        const px = pad.l + (cv / 2) * gW;
        const py = pad.t + gH - Math.min(1, rv / maxRate) * gH;
        cv === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    drawCurve(false, '#60a5fa');
    drawCurve(true, '#4ade80');

    // Current point
    const cpx = pad.l + (conc / 2) * gW;
    const cpy = pad.t + gH - Math.min(1, rate / maxRate) * gH;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cpx, cpy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('[A] mol/L →', pad.l + gW / 2, H - 5);
    ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('Rate', 0, 0); ctx.restore();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Rate vs Concentration', pad.l + gW / 2, pad.t - 8);
    ctx.fillStyle = '#60a5fa'; ctx.font = '9px system-ui'; ctx.textAlign = 'left'; ctx.fillText('No catalyst', pad.l + 5, pad.t + 15);
    ctx.fillStyle = '#4ade80'; ctx.fillText('With catalyst', pad.l + 5, pad.t + 28);

  }, [conc, temp, hasCatalyst, rate, computeRate]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
          <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
            <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-orange-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
            <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-orange-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
            <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
          </div>
        </div>
        <div className="rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={graphRef} className="w-full h-full" style={{ display: 'block' }} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">Concentration [A]</span>
            <span className="text-blue-300 font-mono">{conc.toFixed(2)} mol/L</span>
          </div>
          <input type="range" min={0.1} max={2} step={0.05} value={conc} onChange={e => setConc(+e.target.value)} className="w-full accent-blue-500" />
        </div>
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">Temperature</span>
            <span className="text-orange-300 font-mono">{temp} K</span>
          </div>
          <input type="range" min={200} max={700} step={10} value={temp} onChange={e => setTemp(+e.target.value)} className="w-full accent-orange-500" />
        </div>
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
          <div className="text-sm text-slate-400 mb-2">Catalyst</div>
          <button onClick={() => setHasCatalyst(c => !c)}
            className={`w-full py-2 rounded-lg text-sm font-medium transition-colors border ${hasCatalyst ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {hasCatalyst ? '✓ Catalyst Active (Ea reduced)' : '+ Add Catalyst'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'Rate', val: rate.toExponential(2), color: '#f97316' },
          { label: 'Activation Ea', val: hasCatalyst ? '40 kJ/mol' : '70 kJ/mol', color: hasCatalyst ? '#4ade80' : '#f87171' },
          { label: 'Rate Law', val: 'rate = k[A]²', color: '#60a5fa' },
        ].map(({ label, val, color }) => (
          <div key={label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            <div className="text-sm font-bold" style={{ color }}>{val}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <LabReport
        labTitle="Reaction Kinetics"
        aim="To study the effect of concentration, temperature and a catalyst on reaction rate."
        theory="Arrhenius: k = A e^(−Ea/RT). For this second-order model, rate = k[A]²."
        apparatus={['Reaction flask', 'Water bath', 'Stopwatch', 'Catalyst']}
        observations={[
          { label: 'Concentration [A]', value: conc.toFixed(2), unit: 'mol/L' },
          { label: 'Temperature', value: temp, unit: 'K' },
          { label: 'Catalyst', value: hasCatalyst ? 'yes' : 'no' },
          { label: 'Activation energy', value: hasCatalyst ? 40 : 70, unit: 'kJ/mol' },
          { label: 'Rate', value: rate.toExponential(2), unit: 'mol/(L·s)' },
        ]}
        conclusion="Higher concentration or temperature, or a catalyst, increases the rate."
      />
    </div>
  );
}
