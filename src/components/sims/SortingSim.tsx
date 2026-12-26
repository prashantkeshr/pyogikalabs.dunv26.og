import { useEffect, useMemo, useState } from 'react';
import LabReport from '../LabReport';

type Frame = { a: number[]; hot: number[]; compares: number; writes: number };

function run(name: string, input: number[]): Frame[] {
  const a = [...input], frames: Frame[] = [];
  let compares = 0, writes = 0;
  const snap = (...hot: number[]) => frames.push({ a: [...a], hot, compares, writes });
  const less = (x: number, y: number) => { compares++; return x < y; };
  const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j], a[i]]; writes += 2; snap(i, j); };
  if (name === 'Bubble') {
    for (let end = a.length - 1; end > 0; end--) {
      let moved = false;
      for (let i = 0; i < end; i++) { snap(i, i + 1); if (less(a[i + 1], a[i])) { swap(i, i + 1); moved = true; } }
      if (!moved) break;
    }
  } else if (name === 'Selection') {
    for (let i = 0; i < a.length - 1; i++) {
      let m = i;
      for (let j = i + 1; j < a.length; j++) { snap(m, j); if (less(a[j], a[m])) m = j; }
      if (m !== i) swap(i, m);
    }
  } else if (name === 'Insertion') {
    for (let i = 1; i < a.length; i++) for (let j = i; j > 0 && less(a[j], a[j - 1]); j--) swap(j, j - 1);
  } else {
    const quick = (lo: number, hi: number) => {
      if (lo >= hi) return;
      swap(Math.floor((lo + hi) / 2), hi);
      let store = lo;
      for (let i = lo; i < hi; i++) { snap(i, hi); if (less(a[i], a[hi])) { if (i !== store) swap(i, store); store++; } }
      swap(store, hi);
      quick(lo, store - 1); quick(store + 1, hi);
    };
    quick(0, a.length - 1);
  }
  snap();
  return frames;
}

const NAMES = ['Bubble', 'Selection', 'Insertion', 'Quick'];
const shuffled = (n: number) => Array.from({ length: n }, () => 5 + Math.floor(Math.random() * 95));

export default function SortingSim() {
  const [name, setName] = useState('Bubble');
  const [data, setData] = useState(() => shuffled(30));
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frames = useMemo(() => run(name, data), [name, data]);
  const frame = frames[Math.min(step, frames.length - 1)];
  const done = step >= frames.length - 1;

  useEffect(() => {
    if (!playing || done) return;
    const id = setTimeout(() => setStep(s => s + 1), 40);
    return () => clearTimeout(id);
  }, [playing, step, done]);

  const restart = (next: () => void) => { setPlaying(false); setStep(0); next(); };
  const totals = NAMES.map(n => { const all = run(n, data); return { n, f: all[all.length - 1] }; });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {NAMES.map(n => <button key={n} onClick={() => restart(() => setName(n))} className={`px-3 py-1.5 text-sm rounded-lg border ${name === n ? 'border-orange-500/60 text-orange-300 bg-orange-500/10' : 'border-slate-700 text-slate-400'}`}>{n} sort</button>)}
      </div>
      <div className="flex items-end gap-0.5 h-56 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
        {frame.a.map((v, i) => <div key={i} className={`flex-1 rounded-t ${frame.hot.includes(i) ? 'bg-orange-400' : done ? 'bg-emerald-500' : 'bg-blue-500/70'}`} style={{ height: `${v}%` }} />)}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <button onClick={() => { if (done) setStep(0); setPlaying(done ? true : !playing); }} className="px-4 py-1.5 text-sm font-semibold rounded-lg bg-orange-500 text-white">{playing && !done ? 'Pause' : 'Play'}</button>
        <button onClick={() => { setPlaying(false); setStep(s => Math.min(s + 1, frames.length - 1)); }} className="px-3 py-1.5 text-sm rounded-lg border border-slate-700 text-slate-400">Step</button>
        <button onClick={() => restart(() => setData(shuffled(30)))} className="px-3 py-1.5 text-sm rounded-lg border border-slate-700 text-slate-400">New data</button>
        <span className="text-sm text-slate-400 font-mono">Comparisons {frame.compares} · Writes {frame.writes}</span>
      </div>
      <table className="text-xs text-slate-300 w-full max-w-md">
        <thead><tr className="text-left text-slate-500"><th>Algorithm</th><th>Comparisons</th><th>Writes</th></tr></thead>
        <tbody>{totals.map(t => <tr key={t.n} className="border-t border-slate-800 font-mono"><td className="py-1">{t.n}</td><td>{t.f.compares}</td><td>{t.f.writes}</td></tr>)}</tbody>
      </table>
      <LabReport
        labTitle="Sorting Algorithms"
        aim="To compare bubble, selection, insertion and quick sort by counting comparisons and writes."
        theory="Bubble, selection and insertion sort take time proportional to n² on average. Quick sort splits the list around a pivot and takes about n log n on average, but n² in the worst case. Insertion sort is very fast on data that is already nearly sorted."
        apparatus={['Sorting visualiser', 'Random data set of 30 values']}
        variables={[{ name: 'Independent', desc: 'Algorithm' }, { name: 'Dependent', desc: 'Comparisons and writes' }]}
        observations={totals.map(t => ({ label: `${t.n} sort`, value: `${t.f.compares} comparisons, ${t.f.writes} writes` }))}
        conclusion={`On this data set, ${[...totals].sort((x, y) => x.f.compares - y.f.compares)[0].n} sort needed the fewest comparisons.`}
      />
    </div>
  );
}
