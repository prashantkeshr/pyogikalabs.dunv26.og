import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

interface Particle { x: number; y: number; vx: number; vy: number; side: 'left' | 'right'; r: number; type: 'water' | 'solute' }

function rand(min: number, max: number) { return Math.random() * (max - min) + min; }

export default function OsmosisSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const [leftConc, setLeftConc] = useState(5);
  const [rightConc, setRightConc] = useState(15);
  const [temp, setTemp] = useState(25);
  const [cvZoom, setCvZoom] = useState(1);
  const [netFlowDir, setNetFlowDir] = useState<'left' | 'right' | 'none'>('none');

  const W_REF = 700, H_REF = 320;
  const MEMBRANE_X = W_REF / 2;
  const PORE_SIZE = 10; // water molecules pass, solute don't

  const initParticles = useCallback(() => {
    const ps: Particle[] = [];
    const speed = () => (temp / 25) * 1.5;
    // Left side: water + solute
    for (let i = 0; i < 40; i++) {
      ps.push({ x: rand(30, MEMBRANE_X - 20), y: rand(30, H_REF - 30), vx: rand(-1,1)*speed(), vy: rand(-1,1)*speed(), side: 'left', r: 5, type: 'water' });
    }
    for (let i = 0; i < leftConc * 2; i++) {
      ps.push({ x: rand(30, MEMBRANE_X - 25), y: rand(30, H_REF - 30), vx: rand(-0.5,0.5)*speed(), vy: rand(-0.5,0.5)*speed(), side: 'left', r: 8, type: 'solute' });
    }
    // Right side
    for (let i = 0; i < 40; i++) {
      ps.push({ x: rand(MEMBRANE_X + 20, W_REF - 30), y: rand(30, H_REF - 30), vx: rand(-1,1)*speed(), vy: rand(-1,1)*speed(), side: 'right', r: 5, type: 'water' });
    }
    for (let i = 0; i < rightConc * 2; i++) {
      ps.push({ x: rand(MEMBRANE_X + 25, W_REF - 30), y: rand(30, H_REF - 30), vx: rand(-0.5,0.5)*speed(), vy: rand(-0.5,0.5)*speed(), side: 'right', r: 8, type: 'solute' });
    }
    particlesRef.current = ps;
  }, [leftConc, rightConc, temp]);

  useEffect(() => { initParticles(); }, [initParticles]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || W_REF, H = canvas.offsetHeight || H_REF;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }

    const speedMult = (temp / 25) * 1.4;
    let leftWaterCount = 0, rightWaterCount = 0;

    const animate = () => {
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const scaleX = W / W_REF, scaleY = H / H_REF;
      const mx = MEMBRANE_X * scaleX;

      // Background sides
      const lConc = leftConc / 20, rConc = rightConc / 20;
      ctx.fillStyle = `rgba(30,80,120,${0.1 + lConc * 0.2})`;
      ctx.fillRect(0, 0, mx, H);
      ctx.fillStyle = `rgba(120,30,80,${0.1 + rConc * 0.2})`;
      ctx.fillRect(mx, 0, W - mx, H);

      // Membrane
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, H); ctx.stroke();
      ctx.setLineDash([]);
      // Pores
      for (let py = 30 * scaleY; py < H - 30 * scaleY; py += 28 * scaleY) {
        ctx.fillStyle = '#0e1326';
        ctx.fillRect(mx - 3, py, 6, 10 * scaleY);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
        ctx.strokeRect(mx - 3, py, 6, 10 * scaleY);
      }

      // Labels
      ctx.fillStyle = '#60a5fa'; ctx.font = `${13 * Math.min(scaleX,scaleY)}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText(`Left side`, mx / 2, 18 * scaleY);
      ctx.fillText(`Conc: ${leftConc} units`, mx / 2, 32 * scaleY);
      ctx.fillStyle = '#f472b6';
      ctx.fillText(`Right side`, mx + (W - mx) / 2, 18 * scaleY);
      ctx.fillText(`Conc: ${rightConc} units`, mx + (W - mx) / 2, 32 * scaleY);

      // Update + draw particles
      leftWaterCount = 0; rightWaterCount = 0;
      for (const p of particlesRef.current) {
        const spd = speedMult;
        p.x += p.vx * spd * scaleX;
        p.y += p.vy * spd * scaleY;
        const px = p.x * scaleX, py = p.y * scaleY;

        // Wall bounce
        if (p.x < p.r + 5) { p.x = p.r + 5; p.vx = Math.abs(p.vx); }
        if (p.y * scaleY < p.r + 40 * scaleY) { p.vy = Math.abs(p.vy); }
        if (p.y * scaleY > H - p.r - 5) { p.vy = -Math.abs(p.vy); }
        if (p.x > W_REF - p.r - 5) { p.x = W_REF - p.r - 5; p.vx = -Math.abs(p.vx); }

        // Membrane interaction
        const nearMembrane = Math.abs(p.x - MEMBRANE_X) < 15;
        if (nearMembrane) {
          if (p.type === 'solute') {
            // Solute cannot pass — bounce back
            if (p.side === 'left' && p.x >= MEMBRANE_X - 15) { p.vx = -Math.abs(p.vx); p.x = MEMBRANE_X - 15; }
            if (p.side === 'right' && p.x <= MEMBRANE_X + 15) { p.vx = Math.abs(p.vx); p.x = MEMBRANE_X + 15; }
          } else {
            // Water passes through based on concentration gradient
            const osmoPressure = (rightConc - leftConc) / 20;
            const crossProb = 0.004 + Math.abs(osmoPressure) * 0.008;
            if (Math.random() < crossProb) {
              if (p.side === 'left' && p.x >= MEMBRANE_X - 10 && osmoPressure > 0) {
                p.side = 'right'; p.x = MEMBRANE_X + 12; p.vx = Math.abs(p.vx);
              } else if (p.side === 'right' && p.x <= MEMBRANE_X + 10 && osmoPressure < 0) {
                p.side = 'left'; p.x = MEMBRANE_X - 12; p.vx = -Math.abs(p.vx);
              } else {
                // balanced, small random crossing
                if (p.side === 'left' && p.x >= MEMBRANE_X - 10 && Math.random() < 0.002) {
                  p.side = 'right'; p.x = MEMBRANE_X + 12; p.vx = Math.abs(p.vx);
                } else if (p.side === 'right' && p.x <= MEMBRANE_X + 10 && Math.random() < 0.002) {
                  p.side = 'left'; p.x = MEMBRANE_X - 12; p.vx = -Math.abs(p.vx);
                }
              }
            } else {
              if (p.side === 'left' && p.x >= MEMBRANE_X - 8) { p.vx = -Math.abs(p.vx); }
              if (p.side === 'right' && p.x <= MEMBRANE_X + 8) { p.vx = Math.abs(p.vx); }
            }
          }
        }

        // Count for flow indicator
        if (p.type === 'water') {
          if (p.side === 'left') leftWaterCount++;
          else rightWaterCount++;
        }

        // Draw particle
        const drawX = p.x * scaleX, drawY = p.y * scaleY;
        ctx.beginPath();
        if (p.type === 'water') {
          ctx.arc(drawX, drawY, p.r * Math.min(scaleX,scaleY), 0, Math.PI * 2);
          ctx.fillStyle = p.side === 'left' ? '#3b82f6' : '#ec4899';
          ctx.fill();
          ctx.strokeStyle = p.side === 'left' ? '#60a5fa' : '#f472b6';
          ctx.lineWidth = 1; ctx.stroke();
          // Water label
          ctx.fillStyle = '#fff'; ctx.font = `${7 * Math.min(scaleX,scaleY)}px system-ui`;
          ctx.textAlign = 'center'; ctx.fillText('H₂O', drawX, drawY + 2.5 * Math.min(scaleX,scaleY));
        } else {
          ctx.arc(drawX, drawY, p.r * Math.min(scaleX,scaleY), 0, Math.PI * 2);
          ctx.fillStyle = p.side === 'left' ? '#059669' : '#dc2626';
          ctx.fill();
          ctx.strokeStyle = p.side === 'left' ? '#34d399' : '#f87171';
          ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = `bold ${8 * Math.min(scaleX,scaleY)}px system-ui`;
          ctx.textAlign = 'center'; ctx.fillText('S', drawX, drawY + 3 * Math.min(scaleX,scaleY));
        }
      }

      // Net flow arrow
      const netFlow = rightConc - leftConc;
      if (Math.abs(netFlow) > 1) {
        const arrowY = H / 2;
        const arrowDir = netFlow > 0 ? 1 : -1; // water moves toward higher conc
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(mx + arrowDir * (-40 * scaleX), arrowY);
        ctx.lineTo(mx + arrowDir * 40 * scaleX, arrowY);
        ctx.stroke();
        // Arrowhead
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(mx + arrowDir * 40 * scaleX, arrowY);
        ctx.lineTo(mx + arrowDir * 28 * scaleX, arrowY - 8 * scaleY);
        ctx.lineTo(mx + arrowDir * 28 * scaleX, arrowY + 8 * scaleY);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fbbf24'; ctx.font = `${11 * Math.min(scaleX,scaleY)}px system-ui`;
        ctx.textAlign = 'center';
        ctx.fillText('Net H₂O flow', mx, arrowY - 12 * scaleY);
      } else {
        ctx.fillStyle = '#4ade80'; ctx.font = `${11 * Math.min(scaleX,scaleY)}px system-ui`;
        ctx.textAlign = 'center';
        ctx.fillText('Equilibrium', mx, H / 2 - 12 * scaleY);
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [leftConc, rightConc, temp, initParticles]);

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl bg-[#060c1a] border border-slate-800" style={{ height: 320 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-emerald-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-emerald-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
        {/* Legend */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 text-xs bg-slate-900/80 rounded-lg p-2 border border-slate-700">
          {[['#3b82f6','Water (left)'],['#ec4899','Water (right)'],['#059669','Solute (left)'],['#dc2626','Solute (right)'],['#fbbf24','Net flow']].map(([c,l]) => (
            <div key={l as string} className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full" style={{background: c as string}} /><span className="text-slate-400">{l as string}</span></div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Left Concentration', val: leftConc, set: setLeftConc, min: 0, max: 20, color: '#3b82f6' },
          { label: 'Right Concentration', val: rightConc, set: setRightConc, min: 0, max: 20, color: '#ec4899' },
          { label: 'Temperature (°C)', val: temp, set: setTemp, min: 5, max: 60, color: '#f97316' },
        ].map(({ label, val, set, min, max, color }) => (
          <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">{label}</span>
              <span className="font-mono" style={{ color }}>{val}{label.includes('Temp') ? '°C' : ' units'}</span>
            </div>
            <input type="range" min={min} max={max} value={val} onChange={e => { set(+e.target.value); initParticles(); }}
              className="w-full" style={{ accentColor: color }} />
          </div>
        ))}
      </div>

      <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800 text-sm text-slate-400 grid sm:grid-cols-2 gap-4">
        <div>
          <span className="text-emerald-300 font-semibold">Osmosis</span> — net movement of water across a semi-permeable membrane from low → high solute concentration.
        </div>
        <div>
          <span className="text-blue-300 font-semibold">Semi-permeable membrane</span> — the dashed line. Water molecules (small) pass freely; solute molecules (large) cannot cross.
        </div>
      </div>

      <LabReport
        labTitle="Osmosis"
        aim="To observe the movement of water across a semi-permeable membrane."
        theory="Water moves from the side with lower solute concentration to the side with higher solute concentration."
        apparatus={['Semi-permeable membrane', 'U-tube', 'Sugar solutions', 'Water']}
        observations={[
          { label: 'Left solute concentration', value: leftConc, unit: 'units' },
          { label: 'Right solute concentration', value: rightConc, unit: 'units' },
          { label: 'Temperature', value: temp, unit: '°C' },
          { label: 'Net water movement', value: leftConc === rightConc ? 'none' : leftConc < rightConc ? 'left to right' : 'right to left' },
        ]}
        conclusion="Water moves towards the more concentrated solution until the concentrations balance."
      />
    </div>
  );
}
