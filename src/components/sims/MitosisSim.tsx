import { useEffect, useRef, useState } from 'react';
import LabReport from '@/components/LabReport';

type Phase = 'interphase' | 'prophase' | 'metaphase' | 'anaphase' | 'telophase' | 'cytokinesis';

const PHASES: Phase[] = ['interphase', 'prophase', 'metaphase', 'anaphase', 'telophase', 'cytokinesis'];

const PHASE_INFO: Record<Phase, { title: string; desc: string; color: string }> = {
  interphase: { title: 'Interphase', desc: 'DNA replication occurs. Cell grows and prepares for division. Chromatin is loosely organized.', color: '#3b82f6' },
  prophase: { title: 'Prophase', desc: 'Chromatin condenses into visible chromosomes. Spindle fibers begin to form. Nuclear envelope breaks down.', color: '#8b5cf6' },
  metaphase: { title: 'Metaphase', desc: 'Chromosomes align at the metaphase plate (cell equator). Spindle fibers attach to centromeres.', color: '#06b6d4' },
  anaphase: { title: 'Anaphase', desc: 'Sister chromatids are pulled apart toward opposite poles by spindle fibers. Cell elongates.', color: '#10b981' },
  telophase: { title: 'Telophase', desc: 'Chromosomes reach the poles. Nuclear envelopes reform around each set of chromosomes.', color: '#f59e0b' },
  cytokinesis: { title: 'Cytokinesis', desc: 'Cytoplasm divides. A cleavage furrow forms in animal cells, splitting into two daughter cells.', color: '#f97316' },
};

export default function MitosisSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const [phase, setPhase] = useState<Phase>('interphase');
  const [auto, setAuto] = useState(false);
  const [cvZoom, setCvZoom] = useState(1);
  const progRef = useRef(0);
  const autoTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (auto) {
      autoTimerRef.current = setInterval(() => {
        setPhase(prev => {
          const idx = PHASES.indexOf(prev);
          return PHASES[(idx + 1) % PHASES.length];
        });
      }, 2500);
    } else {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    }
    return () => { if (autoTimerRef.current) clearInterval(autoTimerRef.current); };
  }, [auto]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 400;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }

    let frame = 0;
    const animate = () => {
      frame++;
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;
      const info = PHASE_INFO[phase];
      const t = frame * 0.03;

      // Cell outline — elongates during anaphase
      const elongation = phase === 'anaphase' ? 1.3 : phase === 'telophase' ? 1.2 : 1;
      const rX = 160 * elongation, rY = 120 / elongation;
      const cellGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, rX);
      cellGrad.addColorStop(0, '#0d1f35'); cellGrad.addColorStop(1, '#060e1a');
      ctx.fillStyle = cellGrad;
      ctx.beginPath(); ctx.ellipse(cx, cy, rX, rY, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = info.color + '80'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy, rX, rY, 0, 0, Math.PI * 2); ctx.stroke();

      // Chromosomes
      const numChr = 4; // 4 chromosomes (diploid representation)
      const chrSpread = phase === 'interphase' ? 60 : phase === 'prophase' ? 50 : 0;
      const metaphaseX: number[] = [-60, -20, 20, 60];

      if (phase === 'interphase') {
        // Nucleus with diffuse chromatin
        ctx.strokeStyle = '#3b82f680'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(cx, cy, 50, 40, 0, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2 + t;
          const nx = cx + 25 * Math.cos(angle), ny = cy + 20 * Math.sin(angle);
          ctx.strokeStyle = '#3b82f640'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(nx - 10 * Math.sin(angle), ny - 8 * Math.cos(angle));
          ctx.lineTo(nx + 10 * Math.sin(angle), ny + 8 * Math.cos(angle)); ctx.stroke();
        }
        ctx.fillStyle = '#3b82f6'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('Nucleus', cx, cy + 60);
      } else if (phase === 'prophase') {
        // Condensing chromosomes inside dissolving nucleus
        ctx.strokeStyle = '#8b5cf640'; ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.ellipse(cx, cy, 50, 40, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < numChr; i++) {
          const angle = (i / numChr) * Math.PI * 2;
          const bx = cx + chrSpread * Math.cos(angle), by = cy + (chrSpread * 0.6) * Math.sin(angle);
          drawChromosome(ctx, bx, by, '#8b5cf6', 15, t + i);
        }
        // Spindle forming
        for (let s = 0; s < 3; s++) {
          const sx = cx + (s - 1) * 40;
          ctx.strokeStyle = '#8b5cf640'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx - rX + 10, cy); ctx.lineTo(sx, cy - 15); ctx.lineTo(cx + rX - 10, cy); ctx.stroke();
        }
      } else if (phase === 'metaphase') {
        // Chromosomes aligned at metaphase plate
        ctx.strokeStyle = '#06b6d460'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(cx, cy - rY + 10); ctx.lineTo(cx, cy + rY - 10); ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < numChr; i++) {
          drawChromosome(ctx, cx + metaphaseX[i], cy, '#06b6d4', 18, t + i * 0.5);
          // Spindle fibers
          ctx.strokeStyle = '#06b6d460'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx - rX + 15, cy); ctx.lineTo(cx + metaphaseX[i], cy); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + rX - 15, cy); ctx.lineTo(cx + metaphaseX[i], cy); ctx.stroke();
        }
        ctx.fillStyle = '#06b6d4'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('Metaphase plate', cx, cy + rY - 15);
      } else if (phase === 'anaphase') {
        // Chromatids moving apart
        const sep = 60 + Math.sin(t * 0.5) * 10;
        for (let i = 0; i < numChr; i++) {
          drawChromatid(ctx, cx + metaphaseX[i] * 0.5, cy - sep, '#10b981', 14, t + i);
          drawChromatid(ctx, cx + metaphaseX[i] * 0.5, cy + sep, '#10b981', 14, t + i);
          // Spindle fibers — to poles
          ctx.strokeStyle = '#10b98180'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx - rX * elongation + 15, cy); ctx.lineTo(cx + metaphaseX[i] * 0.5, cy - sep + 7); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + rX * elongation - 15, cy); ctx.lineTo(cx + metaphaseX[i] * 0.5, cy + sep - 7); ctx.stroke();
        }
        ctx.fillStyle = '#10b981'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('← Separating chromatids →', cx, cy);
      } else if (phase === 'telophase') {
        // Two nuclei forming
        const sep2 = 70;
        [cy - sep2, cy + sep2].forEach((ny, ni) => {
          ctx.strokeStyle = '#f59e0b80'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(cx, ny, 50, 35, 0, 0, Math.PI * 2); ctx.stroke();
          for (let i = 0; i < numChr; i++) {
            const nx = cx + (metaphaseX[i] * 0.6);
            drawChromatid(ctx, nx, ny + (ni === 0 ? -5 : 5), '#f59e0b', 10, t + i);
          }
        });
        // Cleavage furrow hint
        ctx.strokeStyle = '#f59e0b40'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - 50, cy); ctx.lineTo(cx + 50, cy); ctx.stroke();
      } else if (phase === 'cytokinesis') {
        // Two daughter cells
        const gap = 20 + Math.sin(t * 0.3) * 5;
        [cy - 65 - gap, cy + 65 + gap].forEach(dcy => {
          const dGrad = ctx.createRadialGradient(cx, dcy, 10, cx, dcy, 60);
          dGrad.addColorStop(0, '#1a2d20'); dGrad.addColorStop(1, '#060e1a');
          ctx.fillStyle = dGrad;
          ctx.beginPath(); ctx.ellipse(cx, dcy, 70, 55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#f9741680'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(cx, dcy, 70, 55, 0, 0, Math.PI * 2); ctx.stroke();
          // Mini nucleus
          ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(cx, dcy, 28, 22, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#f97316'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
          ctx.fillText('2n', cx, dcy + 4);
        });
        ctx.fillStyle = '#f97316'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('Two daughter cells', cx, cy);
      }

      // Phase label at top
      ctx.fillStyle = info.color; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(info.title.toUpperCase(), cx, 25);

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase]);

  return (
    <div className="space-y-4">
      {/* Phase buttons */}
      <div className="flex flex-wrap gap-1.5">
        {PHASES.map(ph => (
          <button key={ph} onClick={() => { setPhase(ph); setAuto(false); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border capitalize transition-colors ${phase === ph ? 'text-white border-current' : 'border-slate-700 text-slate-400 hover:text-white'}`}
            style={phase === ph ? { backgroundColor: PHASE_INFO[ph].color + '33', borderColor: PHASE_INFO[ph].color + '80', color: PHASE_INFO[ph].color } : {}}>
            {PHASE_INFO[ph].title}
          </button>
        ))}
        <button onClick={() => setAuto(a => !a)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border ml-auto transition-colors ${auto ? 'bg-green-500/20 border-green-500/50 text-green-300' : 'border-slate-700 text-slate-400'}`}>
          {auto ? '⏸ Pause' : '▶ Auto'}
        </button>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-[#060e1a] border border-slate-800" style={{ height: 400 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-green-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-green-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      {/* Phase progress bar */}
      <div className="flex gap-1">
        {PHASES.map((ph, i) => (
          <div key={ph} onClick={() => { setPhase(ph); setAuto(false); }} className="flex-1 h-1.5 rounded-full cursor-pointer transition-all"
            style={{ backgroundColor: phase === ph ? PHASE_INFO[ph].color : '#1e2d47' }} />
        ))}
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800">
        <div className="text-sm font-semibold mb-1" style={{ color: PHASE_INFO[phase].color }}>{PHASE_INFO[phase].title}</div>
        <div className="text-sm text-slate-400">{PHASE_INFO[phase].desc}</div>
      </div>

      <LabReport
        labTitle="Mitosis"
        aim="To identify the stages of mitotic cell division."
        theory="Mitosis produces two genetically identical daughter nuclei: prophase, metaphase, anaphase and telophase, followed by cytokinesis."
        apparatus={['Microscope', 'Onion root tip slide', 'Acetocarmine stain']}
        observations={[
          { label: 'Stage observed', value: PHASE_INFO[phase].title },
          { label: 'What happens', value: PHASE_INFO[phase].desc },
        ]}
        conclusion="Each daughter cell receives a full copy of the chromosomes."
      />
    </div>
  );
}

function drawChromosome(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number, t: number) {
  const wobble = Math.sin(t) * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  // Sister chromatids side by side
  ctx.beginPath(); ctx.moveTo(x - 3 + wobble, y - size); ctx.lineTo(x - 3 + wobble, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3 + wobble, y - size); ctx.lineTo(x + 3 + wobble, y); ctx.stroke();
  // Centromere
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + wobble, y - size / 2, 4, 0, Math.PI * 2); ctx.fill();
  // Arms below centromere
  ctx.beginPath(); ctx.moveTo(x - 3 + wobble, y); ctx.lineTo(x - 3 + wobble, y + size * 0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 3 + wobble, y); ctx.lineTo(x + 3 + wobble, y + size * 0.7); ctx.stroke();
}

function drawChromatid(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number, t: number) {
  const wobble = Math.sin(t) * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + wobble, y - size); ctx.lineTo(x + wobble, y + size); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + wobble, y, 4, 0, Math.PI * 2); ctx.fill();
}
