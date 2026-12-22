import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport, { type ReportObs } from '@/components/LabReport';

type Tool = 'point' | 'line' | 'circle' | 'polygon' | 'measure' | 'erase';
type Pt = { x: number; y: number };
type Shape =
  | { type: 'point'; p: Pt; label: string }
  | { type: 'line'; a: Pt; b: Pt }
  | { type: 'circle'; center: Pt; r: number }
  | { type: 'polygon'; pts: Pt[]; closed: boolean };

const dist = (a: Pt, b: Pt) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
const snap = (p: Pt, shapes: Shape[], threshold = 15): Pt => {
  for (const s of shapes) {
    if (s.type === 'point' && dist(p, s.p) < threshold) return s.p;
    if (s.type === 'line') {
      if (dist(p, s.a) < threshold) return s.a;
      if (dist(p, s.b) < threshold) return s.b;
    }
  }
  return p;
};

export default function GeometrySim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>('point');
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [pending, setPending] = useState<Pt[]>([]);
  const [mouse, setMouse] = useState<Pt>({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [cvZoom, setCvZoom] = useState(1);
  const pointCount = useRef(0);

  const getCanvas = () => canvasRef.current!;
  const toCanvasPt = useCallback((e: MouseEvent | React.MouseEvent): Pt => {
    const rect = getCanvas().getBoundingClientRect();
    return { x: (e.clientX - rect.left) / cvZoom, y: (e.clientY - rect.top) / cvZoom };
  }, [cvZoom]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    const p = snap(toCanvasPt(e), shapes);
    if (tool === 'erase') {
      setShapes(prev => prev.filter(s => {
        if (s.type === 'point') return dist(p, s.p) > 15;
        if (s.type === 'line') {
          const len2 = (s.b.x - s.a.x) ** 2 + (s.b.y - s.a.y) ** 2 || 1;
          const t = Math.max(0, Math.min(1, ((p.x - s.a.x) * (s.b.x - s.a.x) + (p.y - s.a.y) * (s.b.y - s.a.y)) / len2));
          const d = dist(p, { x: s.a.x + t * (s.b.x - s.a.x), y: s.a.y + t * (s.b.y - s.a.y) });
          return d > 15;
        }
        if (s.type === 'circle') return Math.abs(dist(p, s.center) - s.r) > 15;
        return true;
      }));
      return;
    }
    if (tool === 'point') {
      const label = String.fromCharCode(65 + (pointCount.current++ % 26));
      setShapes(prev => [...prev, { type: 'point', p, label }]);
    } else if (tool === 'line') {
      if (pending.length === 0) setPending([p]);
      else { setShapes(prev => [...prev, { type: 'line', a: pending[0], b: p }]); setPending([]); }
    } else if (tool === 'circle') {
      if (pending.length === 0) setPending([p]);
      else { setShapes(prev => [...prev, { type: 'circle', center: pending[0], r: dist(pending[0], p) }]); setPending([]); }
    } else if (tool === 'polygon') {
      if (pending.length >= 2 && dist(p, pending[0]) < 20) {
        setShapes(prev => [...prev, { type: 'polygon', pts: [...pending], closed: true }]);
        setPending([]);
      } else {
        setPending(prev => [...prev, p]);
      }
    } else if (tool === 'measure') {
      if (pending.length === 0) setPending([p]);
      else {
        const d = dist(pending[0], p);
        setShapes(prev => [...prev, { type: 'line', a: pending[0], b: p }]);
        setPending([]);
        // Distance shown on line
      }
    }
  }, [tool, pending, shapes, toCanvasPt]);

  const handleDblClick = useCallback(() => {
    if (tool === 'polygon' && pending.length >= 3) {
      // the two clicks of a double-click add the same vertex twice
      const pts = pending.filter((p, i) => i === 0 || dist(p, pending[i - 1]) > 5);
      setShapes(prev => [...prev, { type: 'polygon', pts, closed: true }]);
      setPending([]);
    }
  }, [tool, pending]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    setMouse(toCanvasPt(e));
  }, [toCanvasPt]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 480;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Grid
    if (showGrid) {
      ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = '#2a3f60'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    }

    // Draw shapes
    for (const s of shapes) {
      ctx.strokeStyle = '#60a5fa'; ctx.fillStyle = '#60a5fa'; ctx.lineWidth = 2;
      if (s.type === 'point') {
        ctx.beginPath(); ctx.arc(s.p.x, s.p.y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(s.label, s.p.x + 8, s.p.y - 6);
      } else if (s.type === 'line') {
        ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
        const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
        ctx.fillStyle = '#fbbf24'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(`${dist(s.a, s.b).toFixed(1)}`, mx, my - 7);
      } else if (s.type === 'circle') {
        ctx.beginPath(); ctx.arc(s.center.x, s.center.y, s.r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#a78bfa'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(`r=${s.r.toFixed(1)}`, s.center.x, s.center.y - s.r - 7);
        ctx.beginPath(); ctx.arc(s.center.x, s.center.y, 4, 0, Math.PI * 2); ctx.fill();
      } else if (s.type === 'polygon') {
        ctx.strokeStyle = '#4ade80';
        ctx.beginPath(); ctx.moveTo(s.pts[0].x, s.pts[0].y);
        for (const pt of s.pts) ctx.lineTo(pt.x, pt.y);
        if (s.closed) ctx.closePath();
        ctx.stroke();
        if (s.closed) {
          ctx.fillStyle = 'rgba(74,222,128,0.07)'; ctx.fill();
          // area via shoelace
          let area = 0;
          for (let i = 0; i < s.pts.length; i++) {
            const j = (i + 1) % s.pts.length;
            area += s.pts[i].x * s.pts[j].y - s.pts[j].x * s.pts[i].y;
          }
          area = Math.abs(area) / 2;
          const cx2 = s.pts.reduce((a, p) => a + p.x, 0) / s.pts.length;
          const cy2 = s.pts.reduce((a, p) => a + p.y, 0) / s.pts.length;
          ctx.fillStyle = '#4ade80'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
          ctx.fillText(`A=${area.toFixed(0)}`, cx2, cy2);
        }
      }
    }

    // Pending polygon or line preview
    if (pending.length > 0) {
      ctx.strokeStyle = '#fbbf2480'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(pending[0].x, pending[0].y);
      for (const pt of pending.slice(1)) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(mouse.x, mouse.y);
      ctx.stroke(); ctx.setLineDash([]);

      for (const pt of pending) {
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2); ctx.fill();
      }
      if (tool === 'polygon' && pending.length >= 2) {
        ctx.strokeStyle = '#fbbf2440'; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(pending[0].x, pending[0].y); ctx.stroke();
        ctx.setLineDash([]);
        if (dist(mouse, pending[0]) < 20) {
          ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(pending[0].x, pending[0].y, 10, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }

    // Cursor indicator
    ctx.fillStyle = tool === 'erase' ? '#f87171' : '#60a5fa';
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 3, 0, Math.PI * 2); ctx.fill();

    // Status
    ctx.fillStyle = '#475569'; ctx.font = '10px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`(${Math.round(mouse.x)}, ${Math.round(mouse.y)})`, 8, H - 8);

  }, [shapes, pending, mouse, showGrid, tool]);

  const TOOLS: { id: Tool; label: string; shortcut: string }[] = [
    { id: 'point', label: 'Point', shortcut: 'P' },
    { id: 'line', label: 'Line', shortcut: 'L' },
    { id: 'circle', label: 'Circle', shortcut: 'C' },
    { id: 'polygon', label: 'Polygon', shortcut: 'G' },
    { id: 'measure', label: 'Measure', shortcut: 'M' },
    { id: 'erase', label: 'Erase', shortcut: 'E' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 items-center">
        {TOOLS.map(({ id, label, shortcut }) => (
          <button key={id} onClick={() => { setTool(id); setPending([]); }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${tool === id ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {label} <span className="text-xs opacity-50 ml-0.5">{shortcut}</span>
          </button>
        ))}
        <button onClick={() => setShowGrid(g => !g)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${showGrid ? 'bg-slate-700/50 border-slate-600 text-slate-300' : 'border-slate-700 text-slate-500'}`}>
          Grid
        </button>
        <button onClick={() => { setShapes([]); setPending([]); pointCount.current = 0; }}
          className="px-3 py-1.5 rounded-lg text-sm font-medium border border-red-700/50 text-red-400 hover:bg-red-500/10 ml-auto transition-colors">
          Clear
        </button>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800 cursor-crosshair" style={{ height: 480 }}
        onClick={handleClick} onDoubleClick={handleDblClick} onMouseMove={handleMouseMove}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={e => { e.stopPropagation(); setCvZoom(z => Math.min(3, z * 1.25)); }} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={e => { e.stopPropagation(); setCvZoom(z => Math.max(0.4, z * 0.8)); }} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={e => { e.stopPropagation(); setCvZoom(1); }} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center text-sm">
        {[
          { label: 'Points', val: shapes.filter(s => s.type === 'point').length },
          { label: 'Lines', val: shapes.filter(s => s.type === 'line').length },
          { label: 'Shapes', val: shapes.filter(s => s.type === 'circle' || s.type === 'polygon').length },
        ].map(({ label, val }) => (
          <div key={label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            <div className="text-blue-300 font-bold text-lg">{val}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>
      <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-800 text-xs text-slate-500">
        Line/Circle: click two points. Polygon: click vertices, double-click or close to finish. Measure: shows segment length. Polygon area shown at centroid.
      </div>

      <LabReport
        labTitle="Geometry Explorer"
        aim="To construct figures and measure lengths, radii and areas."
        theory="Distance = √((x2−x1)² + (y2−y1)²). Polygon area follows from the shoelace formula."
        apparatus={['Geometry canvas']}
        observations={[
          { label: 'Points', value: shapes.filter(x => x.type === 'point').length },
          ...shapes.flatMap((x, i): ReportObs[] => x.type === 'line' ? [{ label: `Line ${i + 1} length`, value: dist(x.a, x.b).toFixed(1), unit: 'px' }] : x.type === 'circle' ? [{ label: `Circle ${i + 1} radius`, value: x.r.toFixed(1), unit: 'px' }] : x.type === 'polygon' ? [{ label: `Polygon ${i + 1} sides`, value: x.pts.length }] : []),
        ]}
        conclusion="Lengths and areas can be found from the coordinates of the vertices."
      />
    </div>
  );
}
