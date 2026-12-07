import { useEffect, useRef, useState, useCallback } from 'react';

type OpticsMode = 'convex-lens' | 'concave-lens' | 'concave-mirror' | 'convex-mirror';

const MODES: { id: OpticsMode; label: string }[] = [
  { id: 'convex-lens', label: 'Convex Lens' },
  { id: 'concave-lens', label: 'Concave Lens' },
  { id: 'concave-mirror', label: 'Concave Mirror' },
  { id: 'convex-mirror', label: 'Convex Mirror' },
];

export default function OpticsRaySim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<OpticsMode>('convex-lens');
  const [focalLen, setFocalLen] = useState(120);
  const [objDist, setObjDist] = useState(200);
  const [objHeight, setObjHeight] = useState(60);
  const [cvZoom, setCvZoom] = useState(1);

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 360;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2, cy = H / 2;
    const f = focalLen;
    const u = -objDist; // object on left
    const isMirror = mode.includes('mirror');
    const isConverging = mode === 'convex-lens' || mode === 'concave-mirror';
    const fSigned = isConverging ? f : -f;

    // Image distance using lens/mirror formula: 1/v - 1/u = 1/f (mirror) or 1/v + 1/u = 1/f (lens)
    let v: number;
    if (isMirror) {
      v = (fSigned * u) / (u + fSigned);
    } else {
      v = (fSigned * u) / (u - fSigned);
    }
    const m = isMirror ? -v / u : v / u;
    const imgHeight = m * objHeight;
    const isReal = isMirror ? v < 0 : v > 0;

    // Draw background grid
    ctx.strokeStyle = '#1e2d47';
    ctx.lineWidth = 1;
    for (let x = cx % 50; x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = cy % 50; y < H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Principal axis
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.setLineDash([]);

    // Focal points
    const drawFocalPoint = (x: number) => {
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(cx + x, cy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('F', cx + x, cy + 18);
    };
    drawFocalPoint(fSigned);
    if (!isMirror) drawFocalPoint(-fSigned);

    // Optical element (lens or mirror)
    if (isMirror) {
      const mirrorX = cx;
      const r = Math.abs(f) * 2;
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 3;
      ctx.beginPath();
      if (mode === 'concave-mirror') {
        ctx.arc(mirrorX + r * 0.3, cy, r, Math.PI * 0.75, Math.PI * 1.25);
      } else {
        ctx.arc(mirrorX - r * 0.3, cy, r, -Math.PI * 0.25, Math.PI * 0.25);
      }
      ctx.stroke();
      // Centre of curvature
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(cx + (mode === 'concave-mirror' ? fSigned * 2 : fSigned * 2), cy, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 3;
      const lh = Math.min(H * 0.7, Math.abs(fSigned) * 1.5 + 40);
      ctx.beginPath(); ctx.moveTo(cx, cy - lh / 2); ctx.lineTo(cx, cy + lh / 2); ctx.stroke();
      // Arrows on lens
      const arrowDir = isConverging ? 1 : -1;
      ctx.fillStyle = '#60a5fa';
      const drawLensArrow = (y: number, dir: number) => {
        ctx.beginPath();
        ctx.moveTo(cx, y);
        ctx.lineTo(cx - 8 * dir, y + 10 * Math.sign(y - cy));
        ctx.lineTo(cx + 8 * dir, y + 10 * Math.sign(y - cy));
        ctx.closePath(); ctx.fill();
      };
      drawLensArrow(cy - lh / 2, arrowDir);
      drawLensArrow(cy + lh / 2, arrowDir);
    }

    // Object arrow
    const objX = cx + u; // u is negative so object is to left
    const drawArrow = (x: number, tip: number, base: number, color: string, label: string) => {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, tip); ctx.stroke();
      // arrowhead
      ctx.beginPath(); ctx.moveTo(x, tip); ctx.lineTo(x - 7, tip + (tip < base ? -14 : 14)); ctx.lineTo(x + 7, tip + (tip < base ? -14 : 14)); ctx.closePath(); ctx.fill();
      ctx.font = '13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(label, x, tip + (tip < base ? -18 : 18));
    };
    drawArrow(objX, cy - objHeight, cy, '#4ade80', 'Object');

    // Image
    if (isFinite(v) && Math.abs(v) < 2000) {
      const imgX = isMirror ? cx - v : cx + v;
      const imgTip = cy - imgHeight;
      const alpha = isReal ? 1 : 0.5;
      ctx.globalAlpha = alpha;
      drawArrow(imgX, imgTip, cy, isReal ? '#f472b6' : '#a78bfa', isReal ? 'Image (real)' : 'Image (virtual)');
      ctx.globalAlpha = 1;

      // Ray 1: parallel to axis → through focal point
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5; ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(objX, cy - objHeight);
      ctx.lineTo(cx, cy - objHeight);
      if (isMirror) {
        ctx.lineTo(imgX, imgTip);
      } else {
        ctx.lineTo(isConverging ? imgX : (imgX < cx ? -100 : W + 100), imgTip - (imgTip - (cy - objHeight)) * (isConverging ? 0 : -0.1));
        if (!isConverging) { ctx.moveTo(cx, cy - objHeight); ctx.lineTo(-100, cy - objHeight - (cy - objHeight - imgTip) * 2); }
      }
      ctx.stroke();

      // Ray 2: through center
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(objX, cy - objHeight);
      ctx.lineTo(cx, cy);
      ctx.lineTo(imgX, imgTip);
      ctx.stroke();

      // Ray 3: through focal point → parallel after lens
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(objX, cy - objHeight);
      if (isMirror) {
        ctx.lineTo(imgX, imgTip);
      } else {
        const focalPtX = cx + (isConverging ? -fSigned : fSigned);
        ctx.lineTo(cx, cy - objHeight); // hits lens
        ctx.lineTo(isConverging ? W : -100, cy - objHeight); // goes parallel
      }
      ctx.stroke();
    }

    // Info panel
    const imgDist = Math.abs(isFinite(v) ? v : 0);
    const mag = Math.abs(isFinite(m) ? m : 0);
    ctx.setLineDash([]);
    ctx.fillStyle = '#0d1424cc';
    ctx.beginPath(); ctx.roundRect(W - 185, 12, 170, 100, 8); ctx.fill();
    ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '12px system-ui'; ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`Object dist: ${objDist.toFixed(0)} units`, W - 175, 35);
    ctx.fillText(`Focal length: ${focalLen.toFixed(0)} units`, W - 175, 55);
    ctx.fillText(`Image dist: ${isFinite(v) ? Math.abs(v).toFixed(1) : '∞'} units`, W - 175, 75);
    ctx.fillText(`Magnification: ${isFinite(m) ? m.toFixed(2) : '∞'}×`, W - 175, 95);
    ctx.fillText(isReal ? '(Real, inverted)' : '(Virtual, upright)', W - 175, 108);

  }, [mode, focalLen, objDist, objHeight]);

  useEffect(() => { draw(); }, [draw]);
  useEffect(() => {
    const ro = new ResizeObserver(() => draw());
    if (canvasRef.current) ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [draw]);

  return (
    <div className="space-y-4">
      {/* Mode selector */}
      <div className="flex flex-wrap gap-2">
        {MODES.map(m => (
          <button key={m.id} onClick={() => setMode(m.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${mode === m.id ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'}`}>
            {m.label}
          </button>
        ))}
      </div>

      {/* Canvas */}
      <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 360 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
        {/* Legend */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 text-xs">
          {[['#fbbf24','Parallel ray'],['#34d399','Central ray'],['#c084fc','Focal ray'],['#4ade80','Object'],['#f472b6','Real image'],['#a78bfa','Virtual image']].map(([c,l]) => (
            <div key={l as string} className="flex items-center gap-1.5"><div className="w-4 h-0.5 rounded" style={{background: c as string}} /><span className="text-slate-400">{l as string}</span></div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Focal Length', val: focalLen, set: setFocalLen, min: 40, max: 220, unit: 'units' },
          { label: 'Object Distance', val: objDist, set: setObjDist, min: 30, max: 350, unit: 'units' },
          { label: 'Object Height', val: objHeight, set: setObjHeight, min: 10, max: 100, unit: 'units' },
        ].map(({ label, val, set, min, max, unit }) => (
          <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">{label}</span>
              <span className="text-white font-mono">{val} <span className="text-slate-500 text-xs">{unit}</span></span>
            </div>
            <input type="range" min={min} max={max} value={val} onChange={e => set(+e.target.value)}
              className="w-full accent-blue-500" />
          </div>
        ))}
      </div>

      {/* Formula box */}
      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400">
        <span className="text-blue-300 font-mono text-base">
          {mode.includes('lens') ? '1/f = 1/v + 1/u' : '1/f = 1/v + 1/u'}
        </span>
        <span className="ml-4">Magnification m = v/u</span>
        <span className="ml-4 text-slate-500">|u| = {objDist}, f = {mode.includes('concave') ? '-' : ''}{focalLen}</span>
      </div>
    </div>
  );
}
