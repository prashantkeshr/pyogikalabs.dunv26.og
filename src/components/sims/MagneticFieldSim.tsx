import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

type MagMode = 'bar-magnet' | 'two-magnets' | 'solenoid' | 'wire';

export default function MagneticFieldSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<MagMode>('bar-magnet');
  const [strength, setStrength] = useState(60);
  const [polarity, setPolarity] = useState<'attract' | 'repel'>('attract');
  const [current, setCurrent] = useState(5);
  const [cvZoom, setCvZoom] = useState(1);

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 400;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2, cy = H / 2;

    // Field strength factor
    const sf = strength / 60;

    if (mode === 'bar-magnet') {
      const mW = 100, mH = 36;
      // Field lines from a dipole
      const dipoleStrength = sf * 25000;
      const northX = cx + mW / 2, southX = cx - mW / 2;

      // Draw field lines using numerical integration
      const numLines = 16;
      for (let i = 0; i < numLines; i++) {
        const angle = (i / numLines) * Math.PI * 2;
        let x = northX + Math.cos(angle) * 20;
        let y = cy + Math.sin(angle) * 20;
        const alpha = 0.6;

        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.strokeStyle = `rgba(96,165,250,${alpha})`; ctx.lineWidth = 1.5;
        let steps = 0;
        const maxSteps = 300;
        while (steps < maxSteps) {
          // Dipole field
          const dx1 = x - northX, dy1 = y - cy;
          const dx2 = x - southX, dy2 = y - cy;
          const r1 = Math.sqrt(dx1 * dx1 + dy1 * dy1) + 1;
          const r2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) + 1;
          let bx = dipoleStrength * (dx1 / (r1 * r1 * r1) - dx2 / (r2 * r2 * r2));
          let by = dipoleStrength * (dy1 / (r1 * r1 * r1) - dy2 / (r2 * r2 * r2));
          const bMag = Math.sqrt(bx * bx + by * by) + 1e-9;
          const step = 4;
          x += (bx / bMag) * step; y += (by / bMag) * step;
          if (x < 5 || x > W - 5 || y < 5 || y > H - 5) break;
          if (Math.sqrt((x - southX) ** 2 + (y - cy) ** 2) < 15) break;
          ctx.lineTo(x, y);
          steps++;
        }
        ctx.stroke();

        // Arrowhead midway
        const ax = northX + Math.cos(angle) * (mW * 1.2);
        const ay = cy + Math.sin(angle) * 25;
        ctx.fillStyle = '#60a5fa'; ctx.beginPath();
        ctx.arc(ax, ay, 2.5, 0, Math.PI * 2); ctx.fill();
      }

      // Magnet body
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(cx - mW / 2, cy - mH / 2, mW, mH);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx, cy - mH / 2, mW / 2, mH);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - mW / 2, cy - mH / 2, mW / 2, mH);
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - mW / 2, cy - mH / 2, mW, mH);
      // Labels
      ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('N', cx + mW / 4, cy + 6);
      ctx.fillText('S', cx - mW / 4, cy + 6);

    } else if (mode === 'two-magnets') {
      const sep = 130;
      const mW = 70, mH = 28;
      const n1x = cx - sep / 2, n2x = cx + sep / 2;
      // left magnet is S|N; right magnet is S|N to attract, N|S to repel
      const rightSign = polarity === 'attract' ? 1 : -1;
      const sources = [
        { x: n1x - mW / 2, sign: -1 }, { x: n1x + mW / 2, sign: 1 },
        { x: n2x - mW / 2, sign: -rightSign }, { x: n2x + mW / 2, sign: rightSign },
      ];

      ctx.strokeStyle = polarity === 'attract' ? 'rgba(74,222,128,0.6)' : 'rgba(248,113,113,0.6)';
      ctx.lineWidth = 1.5;
      // trace forwards out of each N pole and backwards out of each S pole
      for (const src of sources) {
        for (let li = 0; li < 12; li++) {
          const angle = (li / 12) * Math.PI * 2 + 0.1;
          let x = src.x + Math.cos(angle) * 15;
          let y = cy + Math.sin(angle) * 15;
          ctx.beginPath(); ctx.moveTo(x, y);
          for (let s = 0; s < 400; s++) {
            let bx = 0, by = 0;
            for (const src2 of sources) {
              const dx = x - src2.x, dy = y - cy;
              const r = Math.sqrt(dx * dx + dy * dy) + 1;
              const fac = src2.sign * sf * 20000 / (r * r * r);
              bx += fac * dx; by += fac * dy;
            }
            const bm = Math.sqrt(bx * bx + by * by) + 1e-9;
            x += src.sign * (bx / bm) * 4; y += src.sign * (by / bm) * 4;
            if (x < 5 || x > W - 5 || y < 5 || y > H - 5) break;
            if (sources.some(o => o.sign !== src.sign && Math.hypot(x - o.x, y - cy) < 8)) break;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Draw magnets
      const drawMagnet = (mx: number, flip: boolean) => {
        ctx.fillStyle = '#1e3a5f'; ctx.fillRect(mx - mW / 2, cy - mH / 2, mW, mH);
        ctx.fillStyle = flip ? '#94a3b8' : '#ef4444';
        ctx.fillRect(mx, cy - mH / 2, mW / 2, mH);
        ctx.fillStyle = flip ? '#ef4444' : '#94a3b8';
        ctx.fillRect(mx - mW / 2, cy - mH / 2, mW / 2, mH);
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.strokeRect(mx - mW / 2, cy - mH / 2, mW, mH);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(flip ? 'S' : 'N', mx + mW / 4, cy + 5);
        ctx.fillText(flip ? 'N' : 'S', mx - mW / 4, cy + 5);
      };
      drawMagnet(n1x, false);
      drawMagnet(n2x, polarity === 'repel');

      ctx.fillStyle = polarity === 'attract' ? '#4ade80' : '#f87171';
      ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(polarity === 'attract' ? 'Attraction — unlike poles' : 'Repulsion — like poles', cx, 25);

    } else if (mode === 'solenoid') {
      // Solenoid cross-section
      const solenoidW = 240, solenoidH = 60;
      const turns = 8;
      // Inside field (uniform)
      const fieldStrength = sf * current / 10;
      const alpha = Math.min(0.8, fieldStrength * 0.4);
      ctx.fillStyle = `rgba(96,165,250,${alpha * 0.15})`;
      ctx.fillRect(cx - solenoidW / 2, cy - solenoidH / 2, solenoidW, solenoidH);

      // Field lines inside
      ctx.strokeStyle = `rgba(96,165,250,${alpha})`; ctx.lineWidth = 1.5;
      for (let fy = -20; fy <= 20; fy += 10) {
        ctx.beginPath();
        ctx.moveTo(cx - solenoidW / 2 + 10, cy + fy);
        ctx.lineTo(cx + solenoidW / 2 - 10, cy + fy);
        ctx.stroke();
        // Arrow
        const ax = cx + solenoidW / 2 - 20;
        ctx.fillStyle = `rgba(96,165,250,${alpha})`;
        ctx.beginPath(); ctx.moveTo(ax + 10, cy + fy); ctx.lineTo(ax, cy + fy - 5); ctx.lineTo(ax, cy + fy + 5); ctx.closePath(); ctx.fill();
      }

      // External field lines (loop around)
      ctx.strokeStyle = `rgba(96,165,250,${alpha * 0.4})`; ctx.lineWidth = 1;
      for (let ei = 0; ei < 4; ei++) {
        const ey = (ei - 1.5) * 20;
        ctx.beginPath();
        ctx.moveTo(cx + solenoidW / 2, cy + ey);
        ctx.bezierCurveTo(cx + solenoidW / 2 + 60, cy + ey, cx + solenoidW / 2 + 60, cy + ey + (ey > 0 ? 80 : -80),
          cx, cy + (ey > 0 ? 100 : -100));
        ctx.stroke();
      }

      // Coil winding visual
      for (let t = 0; t < turns; t++) {
        const tx = cx - solenoidW / 2 + (t / (turns - 1)) * solenoidW;
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(tx, cy - solenoidH / 2, 8, 6, 0, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(tx, cy + solenoidH / 2, 8, 6, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      // Top/bottom bars
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - solenoidW / 2, cy - solenoidH / 2); ctx.lineTo(cx + solenoidW / 2, cy - solenoidH / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - solenoidW / 2, cy + solenoidH / 2); ctx.lineTo(cx + solenoidW / 2, cy + solenoidH / 2); ctx.stroke();

      // B field label
      ctx.fillStyle = '#60a5fa'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`B = μ₀nI = μ₀ × ${turns}/${solenoidW/100}m × ${current}A`, cx, H - 15);
      ctx.fillText('N →', cx + solenoidW / 2 + 20, cy + 5);
      ctx.fillText('← S', cx - solenoidW / 2 - 20, cy + 5);

    } else {
      // Wire with circular field lines
      const wireX = cx, wireY = cy;
      ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(wireX, wireY, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(wireX, wireY, 10, 0, Math.PI * 2); ctx.stroke();
      // Dot or cross (current direction)
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(wireX, wireY, 4, 0, Math.PI * 2); ctx.fill(); // dot = out of page

      // Concentric circular field lines
      const numRings = 7;
      for (let r = 1; r <= numRings; r++) {
        const radius = r * 35 * sf;
        const fieldAlpha = Math.max(0.1, 0.8 - r * 0.1);
        ctx.strokeStyle = `rgba(96,165,250,${fieldAlpha})`;
        ctx.lineWidth = Math.max(0.8, 2 - r * 0.2);
        ctx.beginPath(); ctx.arc(wireX, wireY, radius, 0, Math.PI * 2); ctx.stroke();
        // Arrows showing direction (anticlockwise for current out)
        const aAngle = -Math.PI / 4 + (r * 0.3);
        const ax = wireX + radius * Math.cos(aAngle);
        const ay = wireY + radius * Math.sin(aAngle);
        const tangAngle = aAngle - Math.PI / 2; // tangent direction
        ctx.fillStyle = `rgba(96,165,250,${fieldAlpha})`;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(tangAngle);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, 5); ctx.lineTo(-8, -5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fbbf24'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('⊙ Current out of page', wireX, wireY + 15);
      ctx.fillStyle = '#60a5fa';
      ctx.fillText(`B = μ₀I/2πr  (I = ${current}A)`, cx, H - 15);
    }

  }, [mode, strength, polarity, current]);

  useEffect(() => { draw(); }, [draw]);
  useEffect(() => {
    const ro = new ResizeObserver(() => draw());
    if (canvasRef.current) ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [draw]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['bar-magnet','two-magnets','solenoid','wire'] as MagMode[]).map(m => (
          <button key={m} onClick={() => setMode(m)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border capitalize ${mode === m ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {m.replace('-',' ')}
          </button>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-xl bg-[#060a14] border border-slate-800" style={{ height: 400 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-400">Field Strength</span>
            <span className="text-blue-300 font-mono">{strength}%</span>
          </div>
          <input type="range" min={10} max={100} value={strength} onChange={e => setStrength(+e.target.value)} className="w-full accent-blue-500" />
        </div>
        {mode === 'two-magnets' && (
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="text-sm text-slate-400 mb-2">Pole Configuration</div>
            <div className="flex gap-2">
              <button onClick={() => setPolarity('attract')} className={`flex-1 py-1.5 rounded-lg text-sm transition-colors border ${polarity==='attract'?'bg-emerald-500/20 border-emerald-500/50 text-emerald-300':'border-slate-700 text-slate-400'}`}>Attract (N-S)</button>
              <button onClick={() => setPolarity('repel')} className={`flex-1 py-1.5 rounded-lg text-sm transition-colors border ${polarity==='repel'?'bg-red-500/20 border-red-500/50 text-red-300':'border-slate-700 text-slate-400'}`}>Repel (N-N)</button>
            </div>
          </div>
        )}
        {(mode === 'solenoid' || mode === 'wire') && (
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">Current (A)</span>
              <span className="text-orange-300 font-mono">{current} A</span>
            </div>
            <input type="range" min={1} max={20} value={current} onChange={e => setCurrent(+e.target.value)} className="w-full accent-orange-500" />
          </div>
        )}
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400">
        {mode === 'bar-magnet' && 'Field lines run from N → S outside the magnet, and S → N inside. They never cross, and density indicates strength.'}
        {mode === 'two-magnets' && 'Unlike poles attract — field lines connect between them. Like poles repel — field lines curve away from each other.'}
        {mode === 'solenoid' && 'A solenoid produces a uniform field inside. Strength B = μ₀nI where n = turns per metre, I = current.'}
        {mode === 'wire' && "A straight current-carrying wire produces concentric circular field lines. Right-hand rule: thumb points in current direction, fingers curl in B direction."}
      </div>

      <LabReport
        labTitle="Magnetic Field Lines"
        aim="To map the magnetic field of magnets and current-carrying conductors."
        theory="Field lines leave a north pole and enter a south pole. Current also produces a field, with direction given by the right-hand rule."
        apparatus={['Bar magnets', 'Solenoid', 'Power supply', 'Iron filings or compass']}
        observations={[
          { label: 'Arrangement', value: mode.replace('-', ' ') },
          { label: 'Field strength setting', value: strength, unit: '%' },
          ...(mode === 'two-magnets' ? [{ label: 'Poles facing', value: polarity === 'attract' ? 'unlike' : 'like' }] : []),
          ...(mode === 'solenoid' || mode === 'wire' ? [{ label: 'Current', value: current, unit: 'A' }] : []),
        ]}
        conclusion="Field lines never cross, and they are closest where the field is strongest."
      />
    </div>
  );
}
