import { useState } from 'react';
import LabReport from '../LabReport';

export default function NumberBaseSim() {
  const [n, setN] = useState(173);
  const forms = [
    { label: 'Decimal', base: 10 }, { label: 'Binary', base: 2 }, { label: 'Octal', base: 8 }, { label: 'Hexadecimal', base: 16 },
  ].map(f => ({ ...f, text: n.toString(f.base).toUpperCase() }));
  const steps: string[] = [];
  for (let q = n; q > 0; q = Math.floor(q / 2)) steps.push(`${q} ÷ 2 = ${Math.floor(q / 2)} remainder ${q % 2}`);

  return (
    <div className="flex flex-col gap-4">
      <label className="text-sm text-slate-400">Number from 0 to 65535
        <input type="number" min={0} max={65535} value={n} onChange={e => setN(Math.max(0, Math.min(65535, Math.floor(Number(e.target.value) || 0))))}
          className="ml-3 w-32 rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-white font-mono" />
      </label>
      <div className="grid grid-cols-8 gap-1">
        {Array.from({ length: 16 }, (_, i) => 15 - i).map(k => (
          <button key={k} onClick={() => setN(v => v ^ (1 << k))} className={`py-2 rounded border font-mono text-sm ${n & (1 << k) ? 'bg-orange-500/25 border-orange-500/60 text-orange-200' : 'border-slate-800 text-slate-600'}`}>
            {(n >> k) & 1}<span className="block text-[10px] text-slate-500">{2 ** k}</span>
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {forms.map(f => <div key={f.label} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3"><div className="text-xs text-slate-500">{f.label} (base {f.base})</div><div className="text-lg text-white font-mono break-all">{f.text}</div></div>)}
      </div>
      <div className="text-xs text-slate-400 font-mono">
        <div className="text-slate-500 mb-1">Decimal to binary by repeated division (read remainders upwards)</div>
        {steps.length ? steps.map(s => <div key={s}>{s}</div>) : <div>0 is 0 in every base</div>}
      </div>
      <LabReport
        labTitle="Number Systems"
        aim="To convert numbers between decimal, binary, octal and hexadecimal."
        theory="In base b each digit is worth a power of b. Decimal converts to another base by repeated division, reading the remainders from last to first. One hexadecimal digit stands for four bits and one octal digit for three."
        apparatus={['16-bit switch register', 'Base converter']}
        variables={[{ name: 'Independent', desc: 'Decimal number' }, { name: 'Dependent', desc: 'Representation in other bases' }]}
        observations={forms.map(f => ({ label: f.label, value: f.text }))}
        conclusion={`${n} in decimal is ${forms[1].text} in binary and ${forms[3].text} in hexadecimal.`}
      />
    </div>
  );
}
