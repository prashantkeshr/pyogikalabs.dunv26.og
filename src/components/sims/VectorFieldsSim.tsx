import { useEffect, useRef, useState } from 'react';
import LabReport from '@/components/LabReport';

type FieldType = 'linear' | 'rotation' | 'sink' | 'source' | 'saddle' | 'custom';

type FieldDef = {
  label: string;
  fn: (x: number, y: number) => [number, number];
  desc: string;
};

const FIELDS: Record<FieldType, FieldDef> = {
  linear: { label: 'Uniform Flow', fn: () => [1, 0.3], desc: 'Uniform vector field — constant direction and magnitude everywhere.' },
  rotation: { label: 'Rotation', fn: (x, y) => [-y, x], desc: 'Curl field: vectors rotate counterclockwise around the origin.' },
  sink: { label: 'Sink', fn: (x, y) => { const r2 = x * x + y * y + 0.1; return [-x / r2, -y / r2]; }, desc: 'Sink field: vectors point toward the origin (like a drain).' },
  source: { label: 'Source', fn: (x, y) => { const r2 = x * x + y * y + 0.1; return [x / r2, y / r2]; }, desc: 'Source field: vectors radiate outward from the origin.' },
  saddle: { label: 'Saddle Point', fn: (x, y) => [x, -y], desc: 'Saddle field: stable along y-axis, unstable along x-axis. Hyperbolic streamlines.' },
  custom: { label: 'Gravity', fn: (x, y) => { const r = Math.sqrt(x*x + y*y) + 0.5; return [-x/r**2, -y/r**2]; }, desc: 'Gravity-like field: inverse-square attraction to the origin.' },
};

export default function VectorFieldsSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const [fieldType, setFieldType] = useState<FieldType>('rotation');
  const [showStreamlines, setShowStreamlines] = useState(true);
  const [animateFlow, setAnimateFlow] = useState(true);
  const [cvZoom, setCvZoom] = useState(1);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 480;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }

    const field = FIELDS[fieldType];
    const grid = 30; // number of arrows per axis
    const xMin = -3, xMax = 3, yMin = -2.5, yMax = 2.5;

    const toCanvasX = (x: number) => (x - xMin) / (xMax - xMin) * W;
    const toCanvasY = (y: number) => (1 - (y - yMin) / (yMax - yMin)) * H;
    const fromCanvasX = (px: number) => xMin + (px / W) * (xMax - xMin);
    const fromCanvasY = (py: number) => yMax - (py / H) * (yMax - yMin);

    // Find max magnitude for normalization
    let maxMag = 0;
    for (let i = 0; i <= grid; i++) for (let j = 0; j <= grid; j++) {
      const x = xMin + (i / grid) * (xMax - xMin);
      const y = yMin + (j / grid) * (yMax - yMin);
      const [fx, fy] = field.fn(x, y);
      maxMag = Math.max(maxMag, Math.sqrt(fx * fx + fy * fy));
    }
    if (maxMag === 0) maxMag = 1;

    // Particle state for animated flow
    const numParticles = 80;
    const particles = Array.from({ length: numParticles }, (_, i) => ({
      x: xMin + Math.random() * (xMax - xMin),
      y: yMin + Math.random() * (yMax - yMin),
      life: Math.random(),
      maxLife: 2 + Math.random() * 3,
    }));

    const animate = (ts: number) => {
      const dt = 0.016;
      if (animateFlow) timeRef.current += dt;

      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#060a14'); bg.addColorStop(1, '#0a0f1e');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // Grid axes
      ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
      const ax0 = toCanvasX(0), ay0 = toCanvasY(0);
      ctx.beginPath(); ctx.moveTo(ax0, 0); ctx.lineTo(ax0, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, ay0); ctx.lineTo(W, ay0); ctx.stroke();
      for (let x = Math.ceil(xMin); x <= xMax; x++) {
        const px = toCanvasX(x);
        ctx.beginPath(); ctx.moveTo(px, ay0 - 5); ctx.lineTo(px, ay0 + 5); ctx.stroke();
        ctx.fillStyle = '#475569'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(x.toString(), px, ay0 + 16);
      }
      for (let y = Math.ceil(yMin); y <= yMax; y++) {
        const py = toCanvasY(y);
        ctx.beginPath(); ctx.moveTo(ax0 - 5, py); ctx.lineTo(ax0 + 5, py); ctx.stroke();
        ctx.fillStyle = '#475569'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
        ctx.fillText(y.toString(), ax0 - 8, py + 3);
      }

      // Streamlines
      if (showStreamlines) {
        const seeds = [[0, 1], [1, 0], [-1, 0], [0, -1], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5], [2, 0], [-2, 0], [0, 2]];
        for (const [sx, sy] of seeds) {
          ctx.strokeStyle = '#60a5fa18'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(toCanvasX(sx), toCanvasY(sy));
          let cx2 = sx, cy2 = sy;
          let started = true;
          for (let step = 0; step < 200; step++) {
            const [fx, fy] = field.fn(cx2, cy2);
            const mag = Math.sqrt(fx * fx + fy * fy);
            if (mag < 0.0001) break;
            cx2 += (fx / mag) * 0.05;
            cy2 += (fy / mag) * 0.05;
            if (cx2 < xMin || cx2 > xMax || cy2 < yMin || cy2 > yMax) break;
            ctx.lineTo(toCanvasX(cx2), toCanvasY(cy2));
          }
          ctx.stroke();
        }
      }

      // Arrow vectors
      const stepX = (xMax - xMin) / grid, stepY = (yMax - yMin) / grid;
      for (let i = 0; i <= grid; i++) for (let j = 0; j <= grid; j++) {
        const x = xMin + i * stepX, y = yMin + j * stepY;
        const [fx, fy] = field.fn(x, y);
        const mag = Math.sqrt(fx * fx + fy * fy);
        if (mag < 0.0001) continue;
        const normMag = mag / maxMag;
        const arrowLen = normMag * 18 + 4;
        const nx = fx / mag, ny = -fy / mag; // flip y for canvas
        const px = toCanvasX(x), py = toCanvasY(y);

        // Color by magnitude: blue → cyan → yellow → red
        const h = (1 - normMag) * 240;
        ctx.strokeStyle = `hsl(${h}, 80%, 55%)`;
        ctx.fillStyle = `hsl(${h}, 80%, 55%)`;
        ctx.lineWidth = 1 + normMag * 1.5;

        // Shaft
        ctx.beginPath();
        ctx.moveTo(px - nx * arrowLen / 2, py - ny * arrowLen / 2);
        ctx.lineTo(px + nx * arrowLen / 2, py + ny * arrowLen / 2);
        ctx.stroke();

        // Arrowhead
        const ax = px + nx * arrowLen / 2, ay = py + ny * arrowLen / 2;
        const headLen = 5 + normMag * 3;
        const angle = Math.atan2(ny, nx);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - headLen * Math.cos(angle - 0.4), ay - headLen * Math.sin(angle - 0.4));
        ctx.lineTo(ax - headLen * Math.cos(angle + 0.4), ay - headLen * Math.sin(angle + 0.4));
        ctx.closePath(); ctx.fill();
      }

      // Animated particles
      if (animateFlow) {
        for (const p of particles) {
          p.life += dt;
          if (p.life > p.maxLife) {
            p.x = xMin + Math.random() * (xMax - xMin);
            p.y = yMin + Math.random() * (yMax - yMin);
            p.life = 0; p.maxLife = 2 + Math.random() * 3;
          }
          const [fx, fy] = field.fn(p.x, p.y);
          const mag = Math.sqrt(fx * fx + fy * fy);
          if (mag > 0.001) { p.x += (fx / mag) * dt * 0.4; p.y += (fy / mag) * dt * 0.4; }
          if (p.x < xMin || p.x > xMax || p.y < yMin || p.y > yMax) {
            p.x = xMin + Math.random() * (xMax - xMin); p.y = yMin + Math.random() * (yMax - yMin); p.life = 0;
          }
          const alpha = Math.min(1, (1 - p.life / p.maxLife) * 2) * 0.7;
          const normMag = Math.min(1, mag / maxMag);
          const h = (1 - normMag) * 240;
          ctx.fillStyle = `hsla(${h}, 90%, 65%, ${alpha})`;
          ctx.beginPath(); ctx.arc(toCanvasX(p.x), toCanvasY(p.y), 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Label
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
      ctx.fillText(`F(x,y) — ${field.label}`, 10, 20);

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [fieldType, showStreamlines, animateFlow]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(Object.entries(FIELDS) as [FieldType, FieldDef][]).map(([key, { label }]) => (
          <button key={key} onClick={() => setFieldType(key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${fieldType === key ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-800" style={{ height: 480 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute top-2 right-2 flex gap-1.5">
          <button onClick={() => setShowStreamlines(s => !s)}
            className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${showStreamlines ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'bg-slate-800 border-slate-600 text-slate-400'}`}>
            Streamlines
          </button>
          <button onClick={() => setAnimateFlow(a => !a)}
            className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${animateFlow ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'bg-slate-800 border-slate-600 text-slate-400'}`}>
            Flow
          </button>
        </div>
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-blue-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400">
        <span className="text-blue-300 font-semibold">{FIELDS[fieldType].label}: </span>
        {FIELDS[fieldType].desc}
        <span className="ml-3 text-slate-500 text-xs">Color: blue = low magnitude → red = high magnitude</span>
      </div>

      <LabReport
        labTitle="Vector Fields"
        aim="To visualise the direction and strength of two-dimensional vector fields."
        theory="A vector field assigns a vector to every point. Streamlines follow the vectors; divergence measures spreading and curl measures rotation."
        apparatus={['Field visualiser']}
        observations={[
          { label: 'Field', value: FIELDS[fieldType].label },
          { label: 'Behaviour', value: FIELDS[fieldType].desc },
        ]}
        conclusion="The pattern of streamlines shows whether a field has sources, sinks or rotation."
      />
    </div>
  );
}
