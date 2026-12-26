import { useState } from 'react';
import LabReport from '../LabReport';

const GATES: Record<string, { expr: string; f: (a: number, b: number) => number }> = {
  AND:  { expr: 'Y = A·B', f: (a, b) => a & b },
  OR:   { expr: 'Y = A + B', f: (a, b) => a | b },
  NAND: { expr: 'Y = (A·B)′', f: (a, b) => 1 - (a & b) },
  NOR:  { expr: 'Y = (A + B)′', f: (a, b) => 1 - (a | b) },
  XOR:  { expr: 'Y = A ⊕ B', f: (a, b) => a ^ b },
  XNOR: { expr: 'Y = (A ⊕ B)′', f: (a, b) => 1 - (a ^ b) },
};
const ROWS = [[0, 0], [0, 1], [1, 0], [1, 1]];

export default function LogicGatesSim() {
  const [gate, setGate] = useState('AND');
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const g = GATES[gate];
  const y = g.f(a, b);
  const sum = a ^ b ^ c, carry = (a & b) | (c & (a ^ b));
  const bit = (label: string, v: number, set: (n: number) => void) => (
    <button onClick={() => set(1 - v)} aria-pressed={v === 1} className={`w-20 py-2 rounded-lg border font-mono ${v ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300' : 'border-slate-700 text-slate-400'}`}>{label} = {v}</button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {Object.keys(GATES).map(n => <button key={n} onClick={() => setGate(n)} className={`px-3 py-1.5 text-sm rounded-lg border ${gate === n ? 'border-orange-500/60 text-orange-300 bg-orange-500/10' : 'border-slate-700 text-slate-400'}`}>{n}</button>)}
      </div>
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 flex flex-wrap items-center justify-center gap-4">
        <div className="flex flex-col gap-2">{bit('A', a, setA)}{bit('B', b, setB)}</div>
        <div className="px-6 py-6 rounded-r-full border-2 border-slate-500 text-white font-head font-bold">{gate}</div>
        <div className={`w-14 h-14 rounded-full flex items-center justify-center font-mono text-lg border-2 ${y ? 'bg-yellow-400 border-yellow-200 text-slate-900' : 'border-slate-600 text-slate-500'}`}>{y}</div>
      </div>
      <p className="text-center text-slate-400 font-mono text-sm">{g.expr}</p>
      <table className="text-sm text-slate-300 w-full max-w-xs mx-auto text-center">
        <thead><tr className="text-slate-500"><th>A</th><th>B</th><th>Y</th></tr></thead>
        <tbody>{ROWS.map(([p, q]) => <tr key={`${p}${q}`} className={`border-t border-slate-800 font-mono ${p === a && q === b ? 'bg-orange-500/15' : ''}`}><td className="py-1">{p}</td><td>{q}</td><td>{g.f(p, q)}</td></tr>)}</tbody>
      </table>
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 flex flex-wrap items-center justify-center gap-4 text-sm text-slate-400">
        <span>Full adder (uses A and B):</span>{bit('Cin', c, setC)}
        <span className="font-mono text-white">Sum = {sum}, Carry = {carry}</span>
      </div>
      <LabReport
        labTitle="Logic Gates and Adders"
        aim="To verify the truth tables of basic logic gates and a full adder."
        theory="A logic gate gives one output bit from its inputs. NAND and NOR are universal gates: any logic circuit can be built from either alone. A full adder gives Sum = A ⊕ B ⊕ Cin and Carry = A·B + Cin·(A ⊕ B)."
        apparatus={['Virtual logic gates', 'Input switches', 'Output lamp']}
        variables={[{ name: 'Independent', desc: 'Input bits' }, { name: 'Dependent', desc: 'Output bit' }]}
        observations={ROWS.map(([p, q]) => ({ label: `${gate}(${p}, ${q})`, value: g.f(p, q) }))}
        conclusion={`The ${gate} gate follows ${g.expr}.`}
      />
    </div>
  );
}
