import { useEffect, useRef, useState, useCallback } from 'react';
import LabReport from '@/components/LabReport';

type DistType = 'normal' | 'binomial' | 'poisson';

export default function StatisticsVizSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dist, setDist] = useState<DistType>('normal');
  const [mu, setMu] = useState(0);
  const [sigma, setSigma] = useState(1);
  const [n, setN] = useState(10);
  const [p, setP] = useState(0.5);
  const [lambda, setLambda] = useState(3);
  const [showCDF, setShowCDF] = useState(false);
  const [cvZoom, setCvZoom] = useState(1);

  const normalPDF = (x: number, m: number, s: number) =>
    (1 / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-((x - m) ** 2) / (2 * s ** 2));

  const poissonPMF = (k: number, lam: number) => {
    let logP = k * Math.log(lam) - lam;
    for (let i = 1; i <= k; i++) logP -= Math.log(i);
    return Math.exp(logP);
  };

  const binomPMF = (k: number, N: number, pp: number) => {
    // log binomial coefficient
    let logC = 0;
    for (let i = 0; i < k; i++) logC += Math.log(N - i) - Math.log(i + 1);
    return Math.exp(logC + k * Math.log(pp) + (N - k) * Math.log(1 - pp));
  };

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.offsetWidth || 700, H = canvas.offsetHeight || 400;
    if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const pad = { l: 55, r: 20, t: 30, b: 45 };
    const gW = W - pad.l - pad.r, gH = H - pad.t - pad.b;

    let xMin = 0, xMax = 1, maxY = 0;
    const barData: { x: number; y: number; label: string }[] = [];
    const lineData: { x: number; y: number }[] = [];
    const cdfData: { x: number; y: number }[] = [];

    if (dist === 'normal') {
      xMin = mu - 4 * sigma; xMax = mu + 4 * sigma;
      maxY = normalPDF(mu, mu, sigma);
      for (let i = 0; i <= 300; i++) {
        const x = xMin + (i / 300) * (xMax - xMin);
        lineData.push({ x, y: normalPDF(x, mu, sigma) });
      }
      let cdf = 0;
      const dx = (xMax - xMin) / 300;
      for (const pt of lineData) { cdf += pt.y * dx; cdfData.push({ x: pt.x, y: Math.min(1, cdf) }); }
    } else if (dist === 'binomial') {
      xMin = -0.5; xMax = n + 0.5;
      for (let k = 0; k <= n; k++) {
        const y = binomPMF(k, n, p);
        barData.push({ x: k, y, label: k.toString() });
        maxY = Math.max(maxY, y);
      }
      let cdf = 0;
      for (const b of barData) { cdf += b.y; cdfData.push({ x: b.x, y: Math.min(1, cdf) }); }
    } else {
      const maxK = Math.ceil(lambda * 3 + 10);
      xMin = -0.5; xMax = maxK + 0.5;
      for (let k = 0; k <= maxK; k++) {
        const y = poissonPMF(k, lambda);
        barData.push({ x: k, y, label: k.toString() });
        maxY = Math.max(maxY, y);
      }
      let cdf = 0;
      for (const b of barData) { cdf += b.y; cdfData.push({ x: b.x, y: Math.min(1, cdf) }); }
    }

    maxY = Math.max(maxY, 0.001) * 1.15;

    const toX = (x: number) => pad.l + ((x - xMin) / (xMax - xMin)) * gW;
    const toY = (y: number) => pad.t + (1 - y / maxY) * gH;

    // Grid
    ctx.strokeStyle = '#1e2d47'; ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + (i / 5) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + gW, y); ctx.stroke();
      const yVal = (1 - i / 5) * maxY;
      ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'right';
      ctx.fillText(yVal.toFixed(3), pad.l - 4, y + 3);
    }
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + gH); ctx.lineTo(pad.l + gW, pad.t + gH); ctx.stroke();

    // Bars
    if (barData.length > 0) {
      const barW = Math.max(2, gW / (xMax - xMin) * 0.7);
      for (const { x, y, label } of barData) {
        const bx = toX(x), by = toY(y), bh = toY(0) - by;
        const grad = ctx.createLinearGradient(bx - barW / 2, by, bx + barW / 2, by + bh);
        grad.addColorStop(0, dist === 'binomial' ? '#6366f1' : '#8b5cf6');
        grad.addColorStop(1, dist === 'binomial' ? '#4338ca' : '#6d28d9');
        ctx.fillStyle = grad;
        ctx.fillRect(bx - barW / 2, by, barW, bh);
        ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 1; ctx.strokeRect(bx - barW / 2, by, barW, bh);
        if (barW > 12) {
          ctx.fillStyle = '#94a3b8'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
          ctx.fillText(label, bx, pad.t + gH + 14);
        }
      }
    }

    // Normal curve fill
    if (dist === 'normal') {
      ctx.beginPath();
      lineData.forEach((pt, i) => {
        const px = toX(pt.x), py = toY(pt.y);
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      });
      ctx.lineTo(toX(lineData[lineData.length - 1].x), pad.t + gH);
      ctx.lineTo(toX(lineData[0].x), pad.t + gH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(99,102,241,0.15)'; ctx.fill();

      // 1σ, 2σ shading
      const sigma1X1 = toX(mu - sigma), sigma1X2 = toX(mu + sigma);
      ctx.fillStyle = 'rgba(99,102,241,0.2)';
      ctx.fillRect(sigma1X1, pad.t, sigma1X2 - sigma1X1, gH);
      ctx.strokeStyle = '#6366f1'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(sigma1X1, pad.t); ctx.lineTo(sigma1X1, pad.t + gH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sigma1X2, pad.t); ctx.lineTo(sigma1X2, pad.t + gH); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#818cf8'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('68.3%', (sigma1X1 + sigma1X2) / 2, pad.t + 15);

      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      lineData.forEach((pt, i) => {
        const px = toX(pt.x), py = toY(pt.y);
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // CDF overlay
    if (showCDF && cdfData.length > 0) {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.setLineDash([6, 3]);
      ctx.beginPath();
      cdfData.forEach((pt, i) => {
        const px = toX(pt.x), py = pad.t + (1 - pt.y) * gH;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      });
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24'; ctx.font = '10px system-ui'; ctx.textAlign = 'left';
      ctx.fillText('CDF', pad.l + 5, pad.t + 12);
    }

    // Mean line
    if (dist !== 'normal') {
      const meanX = dist === 'binomial' ? n * p : lambda;
      const mx = toX(meanX);
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx, pad.t); ctx.lineTo(mx, pad.t + gH); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f87171'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`μ=${meanX.toFixed(2)}`, mx, pad.t + 12);
    } else {
      const mx = toX(mu);
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx, pad.t); ctx.lineTo(mx, pad.t + gH); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f87171'; ctx.font = '10px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(`μ=${mu}`, mx, pad.t + 12);
    }

    // Title
    const titles: Record<DistType, string> = {
      normal: `Normal Distribution N(μ=${mu}, σ²=${sigma**2})`,
      binomial: `Binomial Distribution B(n=${n}, p=${p})`,
      poisson: `Poisson Distribution P(λ=${lambda})`,
    };
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(titles[dist], pad.l + gW / 2, pad.t - 10);
    ctx.fillStyle = '#94a3b8'; ctx.font = '11px system-ui';
    ctx.fillText(dist === 'normal' ? 'x →' : 'k →', pad.l + gW / 2, H - 8);
    ctx.save(); ctx.translate(14, pad.t + gH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(showCDF ? 'P(X ≤ k) / f(x)' : (dist === 'normal' ? 'f(x)' : 'P(X=k)'), 0, 0); ctx.restore();

  }, [dist, mu, sigma, n, p, lambda, showCDF]);

  const stats = (() => {
    if (dist === 'normal') return { mean: mu, variance: sigma ** 2, std: sigma };
    if (dist === 'binomial') return { mean: n * p, variance: n * p * (1 - p), std: Math.sqrt(n * p * (1 - p)) };
    return { mean: lambda, variance: lambda, std: Math.sqrt(lambda) };
  })();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        {(['normal', 'binomial', 'poisson'] as DistType[]).map(d => (
          <button key={d} onClick={() => setDist(d)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border capitalize transition-colors ${dist === d ? 'bg-purple-500/20 border-purple-500/50 text-purple-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
            {d}
          </button>
        ))}
        <button onClick={() => setShowCDF(c => !c)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ml-auto ${showCDF ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-300' : 'border-slate-700 text-slate-400'}`}>
          CDF
        </button>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-[#070d1e] border border-slate-800" style={{ height: 400 }}>
        <canvas ref={canvasRef} className="w-full h-full" style={{ transform: `scale(${cvZoom})`, transformOrigin: 'center', display: 'block' }} />
        <div className="absolute bottom-2 right-2 flex flex-col gap-1 z-10">
          <button onClick={() => setCvZoom(z => Math.min(3, z * 1.25))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-purple-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">+</button>
          <button onClick={() => setCvZoom(z => Math.max(0.4, z * 0.8))} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-300 hover:bg-purple-500/40 hover:text-white transition-colors text-base font-bold flex items-center justify-center">−</button>
          <button onClick={() => setCvZoom(1)} className="w-7 h-7 rounded-lg border border-slate-600/50 bg-slate-900/75 text-slate-400 hover:bg-slate-700/80 hover:text-white transition-colors text-xs flex items-center justify-center">↺</button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {dist === 'normal' && <>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="text-xs text-slate-400 mb-2">Mean μ: <span className="text-red-300 font-mono">{mu}</span></div>
            <input type="range" min={-5} max={5} step={0.5} value={mu} onChange={e => setMu(+e.target.value)} className="w-full accent-red-500" />
          </div>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="text-xs text-slate-400 mb-2">Std σ: <span className="text-blue-300 font-mono">{sigma}</span></div>
            <input type="range" min={0.1} max={3} step={0.1} value={sigma} onChange={e => setSigma(+e.target.value)} className="w-full accent-blue-500" />
          </div>
        </>}
        {dist === 'binomial' && <>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="text-xs text-slate-400 mb-2">Trials n: <span className="text-purple-300 font-mono">{n}</span></div>
            <input type="range" min={1} max={30} step={1} value={n} onChange={e => setN(+e.target.value)} className="w-full accent-purple-500" />
          </div>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="text-xs text-slate-400 mb-2">Prob p: <span className="text-indigo-300 font-mono">{p}</span></div>
            <input type="range" min={0.05} max={0.95} step={0.05} value={p} onChange={e => setP(+e.target.value)} className="w-full accent-indigo-500" />
          </div>
        </>}
        {dist === 'poisson' && <>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
            <div className="text-xs text-slate-400 mb-2">Rate λ: <span className="text-violet-300 font-mono">{lambda}</span></div>
            <input type="range" min={0.5} max={15} step={0.5} value={lambda} onChange={e => setLambda(+e.target.value)} className="w-full accent-violet-500" />
          </div>
        </>}
        {[
          { label: 'Mean', val: stats.mean.toFixed(3), color: '#f87171' },
          { label: 'Variance', val: stats.variance.toFixed(3), color: '#a78bfa' },
          { label: 'Std Dev', val: stats.std.toFixed(3), color: '#60a5fa' },
        ].map(({ label, val, color }) => (
          <div key={label} className="bg-slate-900/40 rounded-xl p-3 border border-slate-800 text-center">
            <div className="text-sm font-bold" style={{ color }}>{val}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <LabReport
        labTitle="Probability Distributions"
        aim="To compare the shape, mean and spread of probability distributions."
        theory="Normal is continuous with mean μ and variance σ². Binomial has mean np and variance np(1−p). Poisson has mean and variance λ."
        apparatus={['Graphing tool']}
        observations={[
          { label: 'Distribution', value: dist },
          { label: 'Parameters', value: dist === 'normal' ? `μ = ${mu}, σ = ${sigma}` : dist === 'binomial' ? `n = ${n}, p = ${p}` : `λ = ${lambda}` },
          { label: 'Mean', value: stats.mean.toFixed(3) },
          { label: 'Variance', value: stats.variance.toFixed(3) },
          { label: 'Standard deviation', value: stats.std.toFixed(3) },
        ]}
        conclusion="The mean sets where the distribution is centred and the variance how widely it spreads."
      />
    </div>
  );
}
