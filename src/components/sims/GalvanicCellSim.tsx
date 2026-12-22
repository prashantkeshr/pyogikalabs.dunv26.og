import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

type MetalPair = { anode: string; cathode: string; emf: number; anoColor: string; catColor: string; anoIon: string; catIon: string; };

const PAIRS: MetalPair[] = [
  { anode: 'Zinc (Zn)', cathode: 'Copper (Cu)', emf: 1.10, anoColor: '#94a3b8', catColor: '#d97706', anoIon: 'Zn²⁺', catIon: 'Cu²⁺' },
  { anode: 'Zinc (Zn)', cathode: 'Silver (Ag)', emf: 1.56, anoColor: '#94a3b8', catColor: '#e2e8f0', anoIon: 'Zn²⁺', catIon: 'Ag⁺' },
  { anode: 'Iron (Fe)', cathode: 'Copper (Cu)', emf: 0.78, anoColor: '#7f8ea3', catColor: '#d97706', anoIon: 'Fe²⁺', catIon: 'Cu²⁺' },
  { anode: 'Copper (Cu)', cathode: 'Silver (Ag)', emf: 0.46, anoColor: '#d97706', catColor: '#e2e8f0', anoIon: 'Cu²⁺', catIon: 'Ag⁺' },
];

export default function GalvanicCellSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const [pairIdx, setPairIdx] = useState(0);
  const [cvZoom, setCvZoom] = useState(1);
  const pair = PAIRS[pairIdx];

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 400;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }

    type Particle = { x: number; y: number; type: 'electron' | 'cation' | 'anion'; phase: number; };
    const particles: Particle[] = [];
    // Electrons in wire (from anode to cathode via external)
    for (let i = 0; i < 8; i++) particles.push({ x: 0, y: 0, type: 'electron', phase: i / 8 });
    // Cations in salt bridge
    for (let i = 0; i < 5; i++) particles.push({ x: 0, y: 0, type: 'cation', phase: i / 5 });
    // Anions in salt bridge
    for (let i = 0; i < 5; i++) particles.push({ x: 0, y: 0, type: 'anion', phase: i / 5 });

    const animate = (ts: number) => {
      const t = ts / 1000;
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2, cy = H / 2;
      // Cell positions
      const anoX = W * 0.22, catX = W * 0.78;
      const beakerY = H * 0.35, beakerH = H * 0.5, beakerW = W * 0.22;

      // Draw beakers
      const drawBeaker = (bx: number, color: string, label: string, ionLabel: string) => {
        // Solution
        ctx.fillStyle = color + '22';
        ctx.beginPath(); ctx.roundRect(bx - beakerW / 2, beakerY, beakerW, beakerH, [0, 0, 10, 10]); ctx.fill();
        // Walls
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx - beakerW / 2, beakerY);
        ctx.lineTo(bx - beakerW / 2, beakerY + beakerH);
        ctx.lineTo(bx + beakerW / 2, beakerY + beakerH);
        ctx.lineTo(bx + beakerW / 2, beakerY);
        ctx.stroke();
        // Labels
        ctx.fillStyle = '#94a3b8'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(label, bx, beakerY - 10);
        ctx.fillStyle = color; ctx.font = '11px system-ui';
        ctx.fillText(ionLabel + ' solution', bx, beakerY + beakerH + 20);
      };
      drawBeaker(anoX, '#6b7280', pair.anode, pair.anoIon);
      drawBeaker(catX, '#d97706', pair.cathode, pair.catIon);

      // Salt bridge
      const bridgeTop = beakerY - 15, bridgeH = 20;
      ctx.fillStyle = '#1e2d47';
      ctx.beginPath(); ctx.roundRect(cx - 60, bridgeTop, 120, bridgeH, 8); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(cx - 60, bridgeTop, 120, bridgeH, 8); ctx.stroke();
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('Salt Bridge (KCl)', cx, bridgeTop - 6);

      // Connect beakers to salt bridge
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(anoX + beakerW / 2, beakerY + 15); ctx.lineTo(cx - 60, bridgeTop + bridgeH / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(catX - beakerW / 2, beakerY + 15); ctx.lineTo(cx + 60, bridgeTop + bridgeH / 2); ctx.stroke();

      // Electrodes
      const electrodeH = beakerH * 0.75;
      const anoTopY = beakerY - electrodeH * 0.3;
      const catTopY = beakerY - electrodeH * 0.3;

      // Anode (minus sign — oxidation)
      ctx.fillStyle = pair.anoColor;
      ctx.fillRect(anoX - 8, anoTopY, 16, electrodeH);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(anoX - 8, anoTopY, 16, electrodeH);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('−', anoX, anoTopY - 8);
      ctx.fillStyle = '#f87171'; ctx.font = '10px system-ui';
      ctx.fillText('ANODE', anoX, anoTopY - 20);
      ctx.fillText('(oxidation)', anoX, anoTopY - 32);

      // Cathode (plus sign — reduction)
      ctx.fillStyle = pair.catColor;
      ctx.fillRect(catX - 8, catTopY, 16, electrodeH);
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.strokeRect(catX - 8, catTopY, 16, electrodeH);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('+', catX, catTopY - 8);
      ctx.fillStyle = '#4ade80'; ctx.font = '10px system-ui';
      ctx.fillText('CATHODE', catX, catTopY - 20);
      ctx.fillText('(reduction)', catX, catTopY - 32);

      // External wire
      const wireY = anoTopY - 50;
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anoX, anoTopY);
      ctx.lineTo(anoX, wireY);
      ctx.lineTo(catX, wireY);
      ctx.lineTo(catX, catTopY);
      ctx.stroke();

      // Voltmeter
      ctx.fillStyle = '#1e3a5f';
      ctx.beginPath(); ctx.arc(cx, wireY, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`${pair.emf}V`, cx, wireY + 4);
      ctx.fillStyle = '#94a3b8'; ctx.font = '9px system-ui';
      ctx.fillText('EMF', cx, wireY + 32);

      // Animate electrons along wire
      for (const p of particles) {
        if (p.type === 'electron') {
          const prog = (p.phase + t * 0.3) % 1;
          // Path: anode top → left side of voltmeter → cathode top
          const path = [
            [anoX, anoTopY],
            [anoX, wireY],
            [cx - 22, wireY],
            [cx + 22, wireY],
            [catX, wireY],
            [catX, catTopY],
          ];
          const totalSegs = path.length - 1;
          const segIdx = Math.floor(prog * totalSegs);
          const segProg = (prog * totalSegs) % 1;
          const seg = path[Math.min(segIdx, totalSegs - 1)];
          const nxt = path[Math.min(segIdx + 1, totalSegs)];
          if (seg && nxt) {
            p.x = seg[0] + (nxt[0] - seg[0]) * segProg;
            p.y = seg[1] + (nxt[1] - seg[1]) * segProg;
            ctx.fillStyle = '#60a5fa';
            ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center';
            ctx.fillText('e⁻', p.x, p.y + 2.5);
          }
        } else if (p.type === 'cation') {
          // K⁺ ions move toward cathode half-cell
          const prog = (p.phase + t * 0.15) % 1;
          p.x = cx - 60 + prog * 120;
          p.y = bridgeTop + bridgeH / 2;
          ctx.fillStyle = '#a78bfa';
          ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center';
          ctx.fillText('K⁺', p.x, p.y + 2.5);
        } else {
          // Cl⁻ ions move toward anode half-cell
          const prog = (p.phase + t * 0.15) % 1;
          p.x = cx + 60 - prog * 120;
          p.y = bridgeTop + bridgeH / 2;
          ctx.fillStyle = '#f87171';
          ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center';
          ctx.fillText('Cl⁻', p.x, p.y + 2.5);
        }
      }

      // Half-reaction labels
      ctx.fillStyle = '#f87171'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`${pair.anode.split(' ')[0]} → ${pair.anoIon} + 2e⁻`, anoX, beakerY + beakerH + 36);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(pair.catIon === 'Ag⁺' ? '2Ag⁺ + 2e⁻ → 2Ag' : `${pair.catIon} + 2e⁻ → ${pair.cathode.split(' ')[0]}`, catX, beakerY + beakerH + 36);

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [pair]);

  return (
    <div className="space-y-4">
      {/* Metal pair selector */}
      <div className="flex flex-wrap gap-2">
        {PAIRS.map((p, i) => (
          <button key={i} onClick={() => setPairIdx(i)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${pairIdx === i ? 'bg-orange-500/20 border-orange-500/50 text-orange-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {p.anode.split(' ')[0]} / {p.cathode.split(' ')[0]} ({p.emf}V)
          </button>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 400 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-orange-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-orange-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'EMF (Cell Voltage)', val: `${pair.emf} V`, color: '#fbbf24' },
          { label: 'Anode (oxidation)', val: pair.anode, color: '#f87171' },
          { label: 'Cathode (reduction)', val: pair.cathode, color: '#4ade80' },
        ].map(({ label, val, color }) => (
          <div key={label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            <div className="text-sm font-bold" style={{ color }}>{val}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400">
        <span className="text-orange-300 font-semibold">E°cell = E°cathode − E°anode</span>
        <span className="ml-3">Blue dots = electrons in external circuit. Salt bridge maintains electrical neutrality.</span>
      </div>

      <LabReport
        labTitle="Galvanic Cell"
        aim="To measure the EMF of an electrochemical cell."
        theory="Oxidation happens at the anode and reduction at the cathode. E°cell = E°cathode − E°anode. The salt bridge keeps both half-cells neutral."
        apparatus={['Two metal electrodes', 'Ion solutions', 'Salt bridge', 'Voltmeter']}
        observations={[
          { label: 'Anode (oxidation)', value: pair.anode },
          { label: 'Cathode (reduction)', value: pair.cathode },
          { label: 'Anode ion', value: pair.anoIon },
          { label: 'Cathode ion', value: pair.catIon },
          { label: 'Standard EMF', value: pair.emf.toFixed(2), unit: 'V' },
        ]}
        conclusion="Electrons flow through the wire from the anode to the cathode."
      />
    </div>
  );
}
