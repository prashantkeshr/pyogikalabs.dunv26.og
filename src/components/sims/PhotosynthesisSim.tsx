import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

type LimitFactor = 'light' | 'co2' | 'temp' | 'none';

export default function PhotosynthesisSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const [light, setLight] = useState(60);
  const [co2, setCo2] = useState(0.04);
  const [temp, setTemp] = useState(25);
  const [cvZoom, setCvZoom] = useState(1);
  const historyRef = useRef<number[]>([]);

  const computeRate = useCallback((l: number, c: number, t: number) => {
    // Simplified Blackman model: rate = min of each factor's contribution
    const lightFactor = l / 100;
    const co2Factor = Math.min(1, c / 0.04);
    const tempFactor = t <= 5 ? 0.05 : t <= 40 ? (t - 5) / 35 : Math.max(0, 1 - (t - 40) / 20);
    const rawRate = Math.min(lightFactor, co2Factor, tempFactor) * 100;
    return Math.max(0, rawRate);
  }, []);

  const getLimitingFactor = useCallback((l: number, c: number, t: number): LimitFactor => {
    const lf = l / 100;
    const cf = Math.min(1, c / 0.04);
    const tf = t <= 5 ? 0.05 : t <= 40 ? (t - 5) / 35 : Math.max(0, 1 - (t - 40) / 20);
    const minVal = Math.min(lf, cf, tf);
    if (minVal < 0.05) return 'none';
    if (lf === minVal) return 'light';
    if (cf === minVal) return 'co2';
    return 'temp';
  }, []);

  const rate = computeRate(light, co2, temp);
  const limitFactor = getLimitingFactor(light, co2, temp);

  // Draw leaf animation
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 400, H = canvas.offsetHeight || 240;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2, cy = H / 2 + 10;

    // Sun
    const sunAlpha = light / 100;
    ctx.globalAlpha = sunAlpha;
    const sunGrad = ctx.createRadialGradient(80, 50, 5, 80, 50, 60);
    sunGrad.addColorStop(0, '#fef08a');
    sunGrad.addColorStop(0.5, '#fbbf2466');
    sunGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGrad; ctx.beginPath(); ctx.arc(80, 50, 60, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(80, 50, 22, 0, Math.PI * 2); ctx.fill();
    // Rays
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(80 + Math.cos(a) * 26, 50 + Math.sin(a) * 26);
      ctx.lineTo(80 + Math.cos(a) * 42, 50 + Math.sin(a) * 42); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Leaf shape
    const greenIntensity = Math.round(80 + rate * 1.5);
    ctx.fillStyle = `rgb(30,${greenIntensity},40)`;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 80);
    ctx.bezierCurveTo(cx + 90, cy - 60, cx + 90, cy + 60, cx, cy + 80);
    ctx.bezierCurveTo(cx - 90, cy + 60, cx - 90, cy - 60, cx, cy - 80);
    ctx.fill();
    ctx.strokeStyle = `rgb(60,${Math.round(140 + rate)},80)`; ctx.lineWidth = 2; ctx.stroke();

    // Veins
    ctx.strokeStyle = `rgba(80,${Math.round(160 + rate)},60,0.5)`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, cy - 80); ctx.lineTo(cx, cy + 80); ctx.stroke();
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const y = cy + i * 22;
      ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + (i > 0 ? 50 : -50), y - 20 * Math.sign(i)); ctx.stroke();
    }

    // Bubbles (O2) - rate dependent
    const bubbleCount = Math.floor(rate / 15);
    ctx.fillStyle = '#7dd3fc';
    for (let i = 0; i < bubbleCount; i++) {
      const bx = cx + (Math.sin(Date.now() / 300 + i * 1.4) * 60);
      const by = cy + 70 - ((Date.now() / 400 + i * 20) % 120);
      ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // CO2 arrows going in
    if (co2 > 0.01) {
      const co2Alpha = Math.min(1, co2 / 0.08);
      ctx.globalAlpha = co2Alpha;
      ctx.fillStyle = '#94a3b8'; ctx.font = '12px system-ui';
      ctx.fillText('CO₂→', cx + 70, cy - 10);
      ctx.fillText('CO₂→', cx + 70, cy + 20);
      ctx.globalAlpha = 1;
    }

    // Rate display
    ctx.fillStyle = rate > 50 ? '#4ade80' : rate > 20 ? '#fbbf24' : '#f87171';
    ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`O₂ Rate: ${rate.toFixed(1)}%`, cx, H - 12);

    // Limiting factor badge
    if (limitFactor !== 'none') {
      const lfLabels: Record<LimitFactor, string> = { light: 'Limited by: Light', co2: 'Limited by: CO₂', temp: 'Limited by: Temperature', none: '' };
      ctx.fillStyle = '#1e3a5f'; ctx.beginPath(); ctx.roundRect(10, H - 32, 160, 22, 5); ctx.fill();
      ctx.fillStyle = '#f97316'; ctx.font = '11px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(lfLabels[limitFactor], 15, H - 17);
    }

  }, [light, co2, temp, rate, limitFactor]);

  // Draw rate vs light graph
  useEffect(() => {
    const canvas = graphRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 300, H = canvas.offsetHeight || 240;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const pad = { l: 45, r: 15, t: 20, b: 35 };
    const gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;

    // Grid
    ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + gH - (i / 5) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + gW, y); ctx.stroke();
      ctx.fillStyle = '#475569'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
      ctx.fillText(`${i * 20}`, pad.l - 5, y + 4);
    }

    // Axes
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + gH); ctx.lineTo(pad.l + gW, pad.t + gH); ctx.stroke();

    // Rate curves for different CO2 levels
    const co2Levels = [0.02, 0.04, 0.08];
    const colors = ['#60a5fa', '#4ade80', '#f97316'];
    co2Levels.forEach((c, ci) => {
      ctx.strokeStyle = colors[ci]; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let lv = 0; lv <= 100; lv += 2) {
        const r = computeRate(lv, c, temp);
        const px = pad.l + (lv / 100) * gW;
        const py = pad.t + gH - (r / 100) * gH;
        lv === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = colors[ci]; ctx.font = '10px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(`CO₂=${(c * 100).toFixed(1)}%`, pad.l + gW - 70, pad.t + 15 + ci * 15);
    });

    // Current point indicator
    const px = pad.l + (light / 100) * gW;
    const py = pad.t + gH - (rate / 100) * gH;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Light Intensity →', pad.l + gW / 2, H - 5);
    ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('Rate of Photosynthesis', 0, 0); ctx.restore();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px system-ui';
    ctx.fillText('Rate vs Light Intensity', pad.l + gW / 2, pad.t - 5);

  }, [light, co2, temp, rate, computeRate]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-xl bg-[#060c0e] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
          <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
            <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-emerald-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
            <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-emerald-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
            <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
          </div>
        </div>
        <div className="rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 240 }}>
          <canvas ref={graphRef} className="w-full h-full" style={{ display: 'block' }} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Light Intensity', val: light, set: setLight, min: 0, max: 100, unit: '%', color: '#fbbf24' },
          { label: 'CO₂ Concentration', val: co2, set: setCo2, min: 0.01, max: 0.1, step: 0.005, unit: '%', color: '#4ade80', display: (co2 * 100).toFixed(2) + '%' },
          { label: 'Temperature', val: temp, set: setTemp, min: 0, max: 55, unit: '°C', color: '#f97316' },
        ].map(({ label, val, set, min, max, unit, color, display, step }: any) => (
          <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">{label}</span>
              <span className="font-mono" style={{ color }}>{display ?? (val + unit)}</span>
            </div>
            <input type="range" min={min} max={max} step={step ?? 1} value={val} onChange={e => set(+e.target.value)}
              className="w-full" style={{ accentColor: color }} />
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-800 text-center">
          <div className="text-2xl font-bold" style={{ color: rate > 50 ? '#4ade80' : rate > 20 ? '#fbbf24' : '#f87171' }}>{rate.toFixed(1)}%</div>
          <div className="text-xs text-slate-500 mt-1">Photosynthesis Rate</div>
        </div>
        <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-800 text-center">
          <div className="text-sm font-bold text-orange-400">{limitFactor === 'none' ? 'None — Rate = 0' : limitFactor === 'light' ? 'Light Intensity' : limitFactor === 'co2' ? 'CO₂ Concentration' : 'Temperature'}</div>
          <div className="text-xs text-slate-500 mt-1">Limiting Factor</div>
        </div>
        <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-800 text-center">
          <div className="text-sm font-mono text-blue-300">6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂</div>
          <div className="text-xs text-slate-500 mt-1">Overall equation</div>
        </div>
      </div>

      <LabReport
        labTitle="Photosynthesis and Limiting Factors"
        aim="To find which factor limits the rate of photosynthesis."
        theory="The rate is limited by whichever of light, carbon dioxide or temperature is in shortest supply (Blackman)."
        apparatus={['Pondweed', 'Lamp', 'Sodium hydrogencarbonate', 'Thermometer']}
        observations={[
          { label: 'Light intensity', value: light, unit: '%' },
          { label: 'CO₂ concentration', value: (co2 * 100).toFixed(2), unit: '%' },
          { label: 'Temperature', value: temp, unit: '°C' },
          { label: 'Relative rate', value: rate.toFixed(1), unit: '%' },
          { label: 'Limiting factor', value: limitFactor === 'none' ? 'rate is near zero' : limitFactor === 'light' ? 'light' : limitFactor === 'co2' ? 'CO₂' : 'temperature' },
        ]}
        conclusion="Raising a factor increases the rate only while that factor is the limiting one."
      />
    </div>
  );
}
