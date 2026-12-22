import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

export default function EnzymeKineticsSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const [substrate, setSubstrate] = useState(50);
  const [ph, setPh] = useState(7);
  const [temp, setTemp] = useState(37);
  const [inhibitor, setInhibitor] = useState<'none' | 'competitive' | 'non-competitive'>('none');
  const [cvZoom, setCvZoom] = useState(1);

  // Michaelis-Menten with modifiers
  const computeRate = useCallback((s: number, p: number, t: number, inh: string) => {
    const vmax = 100;
    const km = 30;
    // pH effect: bell curve around optimum 7.0
    const phFactor = Math.exp(-0.3 * (p - 7) ** 2);
    // Temperature: increases to ~37°C then denatures
    const tempFactor = t <= 37 ? (t / 37) ** 1.5 : Math.max(0, 1 - (t - 37) / 18);
    const effectiveVmax = vmax * phFactor * tempFactor;

    if (inh === 'competitive') {
      const alpha = 1 + 5; // assume [I]/Ki = 5
      return (effectiveVmax * s) / (alpha * km + s);
    } else if (inh === 'non-competitive') {
      const alpha = 1 + 3;
      return (effectiveVmax / alpha * s) / (km + s);
    }
    return (effectiveVmax * s) / (km + s);
  }, []);

  const rate = computeRate(substrate, ph, temp, inhibitor);

  // Active site animation canvas
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 400, H = canvas.offsetHeight || 240;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;

    // Enzyme body
    const enzymeGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 70);
    enzymeGrad.addColorStop(0, '#1e3a5f');
    enzymeGrad.addColorStop(1, '#0d1f35');
    ctx.fillStyle = enzymeGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 2; ctx.stroke();

    // Active site (pocket shape)
    const isDenatured = temp >= 55 || Math.abs(ph - 7) > 4;
    const pocketDepth = isDenatured ? 5 : 25;
    ctx.fillStyle = '#0a1428';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 15, 25, pocketDepth, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e4a7f'; ctx.lineWidth = 1.5; ctx.stroke();

    if (isDenatured) {
      ctx.fillStyle = '#f87171'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('DENATURED', cx, cy);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui';
      ctx.fillText('Active site lost', cx, cy + 16);
    } else {
      // Substrate molecule near/in active site
      const saturation = rate / 100;
      const subX = cx + (1 - saturation) * 50;
      const subY = isDenatured ? cy - 30 : cy + 15;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(subX, subY, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('S', subX, subY + 4);

      if (inhibitor === 'competitive') {
        ctx.fillStyle = '#f87171';
        ctx.beginPath(); ctx.arc(cx - 15, cy + 25, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px system-ui'; ctx.fillText('I', cx - 15, cy + 29);
      } else if (inhibitor === 'non-competitive') {
        ctx.fillStyle = '#c084fc';
        ctx.beginPath(); ctx.arc(cx + 50, cy - 10, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px system-ui'; ctx.fillText('I', cx + 50, cy - 6);
      }

      // Product arrow
      if (saturation > 0.3) {
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - 50, cy - 20); ctx.lineTo(cx - 80, cy - 40); ctx.stroke();
        ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'left';
        ctx.fillText('P', cx - 85, cy - 42);
        ctx.beginPath(); ctx.arc(cx - 83, cy - 45, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24'; ctx.fill();
      }
    }

    // Rate bar on right
    const barH = H * 0.6, barX = W - 45, barY = (H - barH) / 2;
    ctx.fillStyle = '#1e2d47'; ctx.fillRect(barX, barY, 20, barH); ctx.strokeStyle = '#334155'; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, 20, barH);
    const rateBarH = (rate / 100) * barH;
    const rateColor = rate > 60 ? '#4ade80' : rate > 30 ? '#fbbf24' : '#f87171';
    ctx.fillStyle = rateColor;
    ctx.fillRect(barX, barY + barH - rateBarH, 20, rateBarH);
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Rate', barX + 10, barY - 8);
    ctx.fillStyle = rateColor; ctx.font = 'bold 11px system-ui';
    ctx.fillText(`${rate.toFixed(0)}%`, barX + 10, barY + barH + 15);

    // Label
    ctx.fillStyle = '#60a5fa'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Enzyme–Substrate Complex', cx, 18);

  }, [rate, ph, temp, inhibitor, substrate]);

  // Michaelis-Menten graph
  useEffect(() => {
    const canvas = graphRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 320, H = canvas.offsetHeight || 240;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const pad = { l: 45, r: 20, t: 25, b: 40 };
    const gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;

    ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + gH - (i / 5) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + gW, y); ctx.stroke();
      ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'right';
      ctx.fillText(`${i * 20}`, pad.l - 3, y + 3);
    }
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + gH); ctx.lineTo(pad.l + gW, pad.t + gH); ctx.stroke();

    const drawCurve = (inh: string, color: string, label: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let sv = 0; sv <= 150; sv += 1) {
        const rv = computeRate(sv, ph, temp, inh);
        const px = pad.l + (sv / 150) * gW;
        const py = pad.t + gH - (rv / 100) * gH;
        sv === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    drawCurve('none', '#4ade80', 'Normal');
    if (inhibitor !== 'none') {
      drawCurve(inhibitor, '#f87171', inhibitor === 'competitive' ? 'Competitive' : 'Non-competitive');
    }

    // Vmax line
    const vmaxY = pad.t + gH - (computeRate(1e9, ph, temp, 'none') / 100) * gH;
    ctx.strokeStyle = '#fbbf2444'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pad.l, vmaxY); ctx.lineTo(pad.l + gW, vmaxY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fbbf24'; ctx.font = '9px system-ui'; ctx.textAlign = 'right';
    ctx.fillText('Vmax', pad.l - 3, vmaxY + 3);

    // Current substrate point
    const cpx = pad.l + (substrate / 150) * gW;
    const cpy = pad.t + gH - (rate / 100) * gH;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cpx, cpy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('[Substrate] →', pad.l + gW / 2, H - 5);
    ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('Reaction Rate', 0, 0); ctx.restore();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Michaelis-Menten Curve', pad.l + gW / 2, pad.t - 8);

  }, [substrate, ph, temp, inhibitor, rate, computeRate]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-xl bg-[#060c18] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
          <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
            <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-emerald-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
            <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-emerald-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
            <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
          </div>
        </div>
        <div className="rounded-xl bg-[#060c18] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={graphRef} className="w-full h-full" style={{ display: 'block' }} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { label: '[Substrate]', val: substrate, set: setSubstrate, min: 0, max: 150, unit: 'μM', color: '#4ade80' },
          { label: 'pH', val: ph, set: setPh, min: 0, max: 14, step: 0.5, unit: '', color: '#60a5fa', display: `pH ${ph.toFixed(1)}` },
          { label: 'Temperature', val: temp, set: setTemp, min: 10, max: 80, unit: '°C', color: '#f97316' },
        ].map(({ label, val, set, min, max, step, unit, color, display }: any) => (
          <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">{label}</span>
              <span className="font-mono" style={{ color }}>{display ?? val + unit}</span>
            </div>
            <input type="range" min={min} max={max} step={step ?? 1} value={val} onChange={e => set(+e.target.value)} className="w-full" style={{ accentColor: color }} />
          </div>
        ))}
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
          <div className="text-sm text-slate-400 mb-2">Inhibitor</div>
          <div className="flex flex-wrap gap-1.5">
            {['none','competitive','non-competitive'].map(inh => (
              <button key={inh} onClick={() => setInhibitor(inh as any)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border capitalize ${inhibitor===inh?'bg-red-500/20 border-red-500/50 text-red-300':'border-slate-700 text-slate-400'}`}>
                {inh}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400">
        <span className="text-emerald-300 font-mono text-base">v = Vmax[S] / (Km + [S])</span>
        <span className="ml-3">Competitive inhibitor ↑ apparent Km. Non-competitive inhibitor ↓ apparent Vmax.</span>
      </div>

      <LabReport
        labTitle="Enzyme Kinetics"
        aim="To study the effect of substrate, pH, temperature and inhibitors on enzyme activity."
        theory="Michaelis-Menten: v = Vmax[S] / (Km + [S]). Competitive inhibitors raise the apparent Km; non-competitive inhibitors lower the apparent Vmax."
        apparatus={['Enzyme solution', 'Substrate', 'Buffers', 'Water bath', 'Colorimeter']}
        observations={[
          { label: 'Substrate concentration', value: substrate, unit: 'μM' },
          { label: 'pH', value: ph.toFixed(1) },
          { label: 'Temperature', value: temp, unit: '°C' },
          { label: 'Inhibitor', value: inhibitor },
          { label: 'Reaction rate (model Vmax = 100)', value: rate.toFixed(1) },
        ]}
        conclusion="Rate rises with substrate towards a maximum and falls away from the optimum pH and temperature."
      />
    </div>
  );
}
