import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

const PRESETS = [
  { label: 'Sine', fn: 'sin(x)' },
  { label: 'Parabola', fn: 'x^2 - 4' },
  { label: 'Cubic', fn: 'x^3 - 3*x' },
  { label: 'Rational', fn: '1/x' },
  { label: 'Gaussian', fn: 'exp(-x^2)' },
  { label: 'Log', fn: 'ln(x)' },
];

function parseFn(expr: string): (x: number) => number {
  const e = expr
    .replace(/\^/g, '**')
    .replace(/\bsin\b/g, 'Math.sin')
    .replace(/\bcos\b/g, 'Math.cos')
    .replace(/\btan\b/g, 'Math.tan')
    .replace(/\babs\b/g, 'Math.abs')
    .replace(/\bsqrt\b/g, 'Math.sqrt')
    .replace(/\bexp\b/g, 'Math.exp')
    .replace(/\bln\b/g, 'Math.log')
    .replace(/\blog\b/g, 'Math.log10')
    .replace(/\bpi\b/g, 'Math.PI')
    .replace(/\be\b/g, 'Math.E');
  try {
    // eslint-disable-next-line no-new-func
    return new Function('x', `"use strict"; try { return (${e}); } catch { return NaN; }`) as (x: number) => number;
  } catch {
    return () => NaN;
  }
}

export default function FunctionPlotterSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [expr, setExpr] = useState('sin(x)');
  const [input, setInput] = useState('sin(x)');
  const [xMin, setXMin] = useState(-6.28);
  const [xMax, setXMax] = useState(6.28);
  const [showDeriv, setShowDeriv] = useState(false);
  const [showRoots, setShowRoots] = useState(true);
  const [cvZoom, setCvZoom] = useState(1);

  const fn = useCallback(() => parseFn(expr), [expr])();

  const numericalDeriv = useCallback((f: (x: number) => number, x: number) => {
    const h = 1e-5;
    return (f(x + h) - f(x - h)) / (2 * h);
  }, []);

  const findRoots = useCallback((f: (x: number) => number, a: number, b: number): number[] => {
    const roots: number[] = [];
    const steps = 400;
    const dx = (b - a) / steps;
    for (let i = 0; i < steps; i++) {
      const x1 = a + i * dx, x2 = x1 + dx;
      const y1 = f(x1), y2 = f(x2);
      if (isFinite(y1) && isFinite(y2) && y1 * y2 < 0) {
        // Bisection
        let lo = x1, hi = x2;
        for (let j = 0; j < 30; j++) {
          const mid = (lo + hi) / 2;
          if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid;
        }
        const r = (lo + hi) / 2;
        if (!roots.some(rx => Math.abs(rx - r) < 0.01)) roots.push(r);
      }
    }
    return roots;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 400;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const pad = { l: 50, r: 20, t: 20, b: 40 };
    const gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;

    // Compute y range
    let yMin = Infinity, yMax = -Infinity;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 600; i++) {
      const x = xMin + (i / 600) * (xMax - xMin);
      const y = fn(x);
      if (isFinite(y)) { yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
      pts.push({ x, y });
    }
    if (!isFinite(yMin)) { yMin = -5; yMax = 5; }
    const yRange = Math.max(yMax - yMin, 0.001);
    yMin -= yRange * 0.1; yMax += yRange * 0.1;

    const toCanvasX = (x: number) => pad.l + ((x - xMin) / (xMax - xMin)) * gW;
    const toCanvasY = (y: number) => pad.t + (1 - (y - yMin) / (yMax - yMin)) * gH;

    // Grid
    const nX = 8, nY = 6;
    ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
    for (let i = 0; i <= nX; i++) {
      const x = pad.l + (i / nX) * gW;
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + gH); ctx.stroke();
      const xVal = xMin + (i / nX) * (xMax - xMin);
      ctx.fillStyle = '#475569'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(xVal.toFixed(1), x, pad.t + gH + 14);
    }
    for (let i = 0; i <= nY; i++) {
      const y = pad.t + (i / nY) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + gW, y); ctx.stroke();
      const yVal = yMax - (i / nY) * (yMax - yMin);
      ctx.fillStyle = '#475569'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
      ctx.fillText(yVal.toFixed(1), pad.l - 4, y + 3);
    }

    // Axes
    const axisY = toCanvasY(0), axisX = toCanvasX(0);
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    if (axisY >= pad.t && axisY <= pad.t + gH) {
      ctx.beginPath(); ctx.moveTo(pad.l, axisY); ctx.lineTo(pad.l + gW, axisY); ctx.stroke();
    }
    if (axisX >= pad.l && axisX <= pad.l + gW) {
      ctx.beginPath(); ctx.moveTo(axisX, pad.t); ctx.lineTo(axisX, pad.t + gH); ctx.stroke();
    }
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + gH); ctx.lineTo(pad.l + gW, pad.t + gH); ctx.stroke();

    // Derivative
    if (showDeriv) {
      const dFn = (x: number) => numericalDeriv(fn, x);
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); let startedD = false;
      for (let i = 0; i <= 600; i++) {
        const x = xMin + (i / 600) * (xMax - xMin);
        const y = dFn(x);
        const px = toCanvasX(x), py = toCanvasY(y);
        if (!isFinite(y) || py < pad.t - 20 || py > pad.t + gH + 20) { startedD = false; continue; }
        startedD ? ctx.lineTo(px, py) : (ctx.moveTo(px, py), startedD = true);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }

    // Main function
    ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2.5;
    ctx.beginPath(); let started = false;
    for (const { x, y } of pts) {
      const px = toCanvasX(x), py = toCanvasY(y);
      if (!isFinite(y) || py < pad.t - 20 || py > pad.t + gH + 20) { started = false; continue; }
      started ? ctx.lineTo(px, py) : (ctx.moveTo(px, py), started = true);
    }
    ctx.stroke();

    // Roots
    if (showRoots) {
      const roots = findRoots(fn, xMin, xMax);
      for (const r of roots) {
        const px = toCanvasX(r), py = toCanvasY(0);
        if (px < pad.l || px > pad.l + gW) continue;
        ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4ade80'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(r.toFixed(2), px, py - 10);
      }
    }

    // Labels
    ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('x →', pad.l + gW / 2, H - 5);
    ctx.save(); ctx.translate(12, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('f(x)', 0, 0); ctx.restore();

    // Legend
    ctx.fillStyle = '#60a5fa'; ctx.font = '11px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`f(x) = ${expr}`, pad.l + 5, pad.t + 15);
    if (showDeriv) { ctx.fillStyle = '#f97316'; ctx.fillText(`f′(x)`, pad.l + 5, pad.t + 30); }

  }, [expr, xMin, xMax, showDeriv, showRoots, fn, numericalDeriv, findRoots]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map(p => (
          <button key={p.fn} onClick={() => { setExpr(p.fn); setInput(p.fn); }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${expr === p.fn ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <div className="flex-1 bg-slate-900/60 rounded-xl border border-slate-700 px-3 py-2 flex items-center gap-2">
          <span className="text-slate-400 font-mono text-sm">f(x) =</span>
          <input value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') setExpr(input); }}
            className="flex-1 bg-transparent text-blue-300 font-mono text-sm outline-none" placeholder="e.g. sin(x)*x" />
        </div>
        <button onClick={() => setExpr(input)} className="px-4 py-2 rounded-xl bg-blue-500/20 border border-blue-500/50 text-blue-300 text-sm font-medium hover:bg-blue-500/30 transition-colors">Plot</button>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 400 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 flex-1">
          <div className="text-xs text-slate-400 mb-2">x range</div>
          <div className="flex gap-2 items-center">
            <input type="number" value={xMin} step={0.5} onChange={e => setXMin(+e.target.value)} className="w-20 bg-slate-800 text-slate-300 font-mono text-sm rounded-lg px-2 py-1 border border-slate-700 outline-none" />
            <span className="text-slate-500">to</span>
            <input type="number" value={xMax} step={0.5} onChange={e => setXMax(+e.target.value)} className="w-20 bg-slate-800 text-slate-300 font-mono text-sm rounded-lg px-2 py-1 border border-slate-700 outline-none" />
          </div>
        </div>
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 flex gap-3 items-center">
          {[{ label: 'Show f′(x)', state: showDeriv, set: setShowDeriv }, { label: 'Show roots', state: showRoots, set: setShowRoots }].map(({ label, state, set }) => (
            <button key={label} onClick={() => set(s => !s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${state ? 'bg-orange-500/20 border-orange-500/50 text-orange-300' : 'border-slate-700 text-slate-500'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-800 text-xs text-slate-500">
        Supported: sin, cos, tan, abs, sqrt, exp, ln, log, pi, e, +−×/ and ^ for power. E.g. <span className="text-blue-300 font-mono">x^3 - 2*x + 1</span>
      </div>

      <LabReport
        labTitle="Function Plotter"
        aim="To graph a function and locate its roots."
        theory="A root is a value of x where f(x) = 0. The derivative gives the gradient of the curve."
        apparatus={['Graph plotter']}
        observations={[
          { label: 'Function', value: `f(x) = ${expr}` },
          { label: 'Range', value: `${xMin} to ${xMax}` },
          { label: 'Sign-change roots', value: findRoots(fn, xMin, xMax).map(r => r.toFixed(3)).join(', ') || 'none found' },
        ]}
        conclusion="Roots are where the graph crosses the x-axis; roots that only touch the axis are not detected by this method."
      />
    </div>
  );
}
