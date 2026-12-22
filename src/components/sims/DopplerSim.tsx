import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

export default function DopplerSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const tRef = useRef(0);
  const [sourceSpeed, setSourceSpeed] = useState(0.5); // 0 to 1.5 (Mach)
  const [waveFreq, setWaveFreq] = useState(440); // Hz (source freq)
  const [playing, setPlaying] = useState(true);
  const [cvZoom, setCvZoom] = useState(1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);

  const WAVE_SPEED = 1.0; // normalized

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 360;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }

    type WaveCircle = { cx: number; cy: number; r: number; born: number; };
    const waves: WaveCircle[] = [];
    let lastEmit = 0;
    const emitInterval = 0.5; // seconds between wave fronts
    const SRC_Y = H / 2;
    const SRC_SPEED = sourceSpeed * WAVE_SPEED * 160; // pixels/sec
    let srcX = 60;

    const animate = (ts: number) => {
      const dt = Math.min(0.05, (ts - (tRef.current || ts)) / 1000);
      tRef.current = ts;

      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#060a14'); bgGrad.addColorStop(1, '#0a1020');
      ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      ctx.strokeStyle = '#1e2d47';
      ctx.beginPath(); ctx.moveTo(0, SRC_Y); ctx.lineTo(W, SRC_Y); ctx.stroke();

      // Move source
      srcX += SRC_SPEED * dt;
      if (srcX > W + 40) { srcX = -40; waves.length = 0; }

      // Emit wave fronts
      lastEmit += dt;
      if (lastEmit >= emitInterval) {
        waves.push({ cx: srcX, cy: SRC_Y, r: 1, born: ts / 1000 });
        lastEmit -= emitInterval;
      }

      // Expand waves
      const waveExpandSpeed = WAVE_SPEED * 160; // pixels/sec
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        w.r += waveExpandSpeed * dt;
        if (w.r > W * 1.5) { waves.splice(i, 1); continue; }
        const alpha = Math.max(0, 0.7 - w.r / (W * 0.6));
        ctx.strokeStyle = `rgba(96,165,250,${alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(w.cx, w.cy, w.r, 0, Math.PI * 2); ctx.stroke();
      }

      // Source (speaker)
      const srcAlpha = playing ? 1 : 0.4;
      ctx.globalAlpha = srcAlpha;
      const srcGrad = ctx.createRadialGradient(srcX, SRC_Y, 2, srcX, SRC_Y, 20);
      srcGrad.addColorStop(0, '#fbbf24'); srcGrad.addColorStop(1, '#f97316');
      ctx.fillStyle = srcGrad; ctx.beginPath(); ctx.arc(srcX, SRC_Y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('♪', srcX, SRC_Y + 4);
      ctx.globalAlpha = 1;

      // Observer (ear) on right
      const obsX = W - 60, obsY = SRC_Y;
      ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(obsX, obsY, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('👂', obsX, obsY + 5);

      // Calculate observed frequency
      const v = WAVE_SPEED * 160; // wave speed in px/s
      const vs = SRC_SPEED;        // source speed in px/s
      const fObs = waveFreq * (v / (v - vs));
      const fObs2 = waveFreq * (v / (v + vs)); // observer behind source

      // Frequency annotations
      ctx.fillStyle = '#94a3b8'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(`Source f₀ = ${waveFreq} Hz`, 20, 25);
      ctx.fillStyle = '#60a5fa';
      ctx.fillText(sourceSpeed < 1 ? `Observer ahead: f = ${fObs.toFixed(0)} Hz` : 'Observer ahead: shock wave', 20, 42);
      ctx.fillStyle = '#f87171';
      ctx.fillText(`Observer behind: f = ${fObs2.toFixed(0)} Hz`, 20, 59);

      // Speed label
      const machNum = sourceSpeed.toFixed(2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`Source speed: ${machNum} Mach`, 20, 76);
      if (sourceSpeed >= 1) {
        ctx.fillStyle = '#f87171';
        ctx.fillText('⚡ Supersonic — shock wave!', 20, 93);
        // Mach cone
        const coneAngle = Math.asin(1 / sourceSpeed);
        ctx.strokeStyle = 'rgba(248,113,113,0.5)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(srcX, SRC_Y);
        ctx.lineTo(srcX - Math.cos(coneAngle) * 300, SRC_Y - Math.sin(coneAngle) * 300);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(srcX, SRC_Y);
        ctx.lineTo(srcX - Math.cos(coneAngle) * 300, SRC_Y + Math.sin(coneAngle) * 300);
        ctx.stroke();
      }

      // Direction arrow on source
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(srcX + 20, SRC_Y); ctx.lineTo(srcX + 36, SRC_Y - 6); ctx.lineTo(srcX + 36, SRC_Y + 6); ctx.closePath(); ctx.fill();

      rafRef.current = requestAnimationFrame(animate);
    };

    if (playing) {
      rafRef.current = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [sourceSpeed, waveFreq, playing]);

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-slate-800" style={{ height: 360 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block', background: '#060a14' }} />
        <div className="absolute top-2 right-2 flex gap-1">
          <button onClick={() => setPlaying(p => !p)}
            className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${playing ? 'bg-orange-500/20 border-orange-500/50 text-orange-300' : 'bg-slate-800 border-slate-600 text-slate-300'}`}>
            {playing ? '⏸ Pause' : '▶ Play'}
          </button>
        </div>
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">Source Speed</span>
            <span className={`font-mono font-bold ${sourceSpeed >= 1 ? 'text-red-400' : 'text-orange-300'}`}>{sourceSpeed.toFixed(2)} Mach</span>
          </div>
          <input type="range" min={0} max={1.5} step={0.05} value={sourceSpeed} onChange={e => setSourceSpeed(+e.target.value)} className="w-full accent-orange-500" />
          <div className="flex justify-between text-xs text-slate-600 mt-1"><span>Stationary</span><span>Subsonic</span><span className="text-red-500">Supersonic</span></div>
        </div>
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">Source Frequency</span>
            <span className="text-blue-300 font-mono">{waveFreq} Hz</span>
          </div>
          <input type="range" min={100} max={1000} step={10} value={waveFreq} onChange={e => setWaveFreq(+e.target.value)} className="w-full accent-blue-500" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'Source f₀', val: `${waveFreq} Hz`, color: '#fbbf24' },
          { label: 'Heard (ahead)', val: sourceSpeed < 1 ? `${(waveFreq / (1 - sourceSpeed)).toFixed(0)} Hz` : 'Shock wave', color: '#60a5fa' },
          { label: 'Heard (behind)', val: `${(waveFreq * (1 / (1 + sourceSpeed))).toFixed(0)} Hz`, color: '#f87171' },
        ].map(({ label, val, color }) => (
          <div key={label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            <div className="text-lg font-bold" style={{ color }}>{val}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400">
        <span className="text-blue-300 font-mono text-base">f_obs = f₀ × v/(v ± vₛ)</span>
        <span className="ml-3">— minus when source approaches (higher pitch), plus when receding (lower pitch)</span>
      </div>

      <LabReport
        labTitle="Doppler Effect"
        aim="To study how the observed frequency changes when a source moves."
        theory="For a moving source and a stationary observer f′ = f / (1 ∓ M), where M is source speed divided by wave speed. It is minus when approaching and plus when receding."
        apparatus={['Moving sound source', 'Microphone', 'Frequency meter']}
        observations={[
          { label: 'Source frequency', value: waveFreq, unit: 'Hz' },
          { label: 'Source speed', value: sourceSpeed.toFixed(2), unit: 'Mach' },
          { label: 'Frequency ahead', value: sourceSpeed < 1 ? (waveFreq / (1 - sourceSpeed)).toFixed(0) : 'shock wave', unit: 'Hz' },
          { label: 'Frequency behind', value: (waveFreq / (1 + sourceSpeed)).toFixed(0), unit: 'Hz' },
        ]}
        conclusion="The observed frequency is higher ahead of a moving source and lower behind it."
      />
    </div>
  );
}
