import { useState } from 'react';
import LabReport from '@/components/LabReport';

type Allele = 'A' | 'a' | 'B' | 'b' | 'R' | 'r' | 'T' | 't' | 'Y' | 'y';
type Trait = { name: string; dominant: string; recessive: string; domAllele: Allele; recAllele: Allele };

const TRAITS: Trait[] = [
  { name: 'Pea Color', dominant: 'Yellow (Y)', recessive: 'Green (y)', domAllele: 'Y', recAllele: 'y' },
  { name: 'Pea Shape', dominant: 'Round (R)', recessive: 'Wrinkled (r)', domAllele: 'R', recAllele: 'r' },
  { name: 'Stem Height', dominant: 'Tall (T)', recessive: 'Short (t)', domAllele: 'T', recAllele: 't' },
];

type Genotype = [Allele, Allele];

const display = (g: Genotype) => g[0] + g[1];

const getGametes = (g: Genotype): Allele[] => {
  const [a, b] = g;
  if (a === b) return [a, b];
  return [a, b];
};

const phenotype = (g: Genotype, trait: Trait): string => {
  const [a, b] = g;
  const hasDom = a === trait.domAllele || b === trait.domAllele;
  return hasDom ? trait.dominant : trait.recessive;
};

const getPhenotype = (g: Genotype, trait: Trait): 'dominant' | 'recessive' => {
  return (g[0] === trait.domAllele || g[1] === trait.domAllele) ? 'dominant' : 'recessive';
};

export default function GeneticsPunnettSim() {
  const [traitIdx, setTraitIdx] = useState(0);
  const [crossType, setCrossType] = useState<'mono' | 'di'>('mono');
  const [parent1, setParent1] = useState<Genotype>(['Y', 'y']);
  const [parent2, setParent2] = useState<Genotype>(['Y', 'y']);
  const [dip1A, setDip1A] = useState<Genotype>(['Y', 'y']);
  const [dip1B, setDip1B] = useState<Genotype>(['R', 'r']);
  const [dip2A, setDip2A] = useState<Genotype>(['Y', 'y']);
  const [dip2B, setDip2B] = useState<Genotype>(['R', 'r']);

  const trait = TRAITS[traitIdx];
  const traitB = TRAITS[1]; // second trait for dihybrid

  const makeOptions = (t: Trait): Genotype[] => [
    [t.domAllele, t.domAllele],
    [t.domAllele, t.recAllele],
    [t.recAllele, t.recAllele],
  ];

  // Monohybrid cross
  const monoG1 = getGametes(parent1);
  const monoG2 = getGametes(parent2);
  const monoOffspring: Genotype[] = [];
  for (const a of monoG1) for (const b of monoG2) {
    monoOffspring.push([a, b].sort((x, y) => x < y ? 1 : -1) as Genotype);
  }

  const monoCounts = { dominant: 0, recessive: 0 };
  for (const g of monoOffspring) {
    const ph = getPhenotype(g, trait);
    monoCounts[ph]++;
  }

  // Dihybrid cross (4x4)
  type DiGamete = [Allele, Allele];
  const getDiGametes = (a: Genotype, b: Genotype): DiGamete[] => {
    const aAlleles = getGametes(a);
    const bAlleles = getGametes(b);
    return Array.from(new Set(aAlleles.flatMap(aa => bAlleles.map(bb => `${aa}${bb}`))))
      .map(s => [s[0] as Allele, s[1] as Allele]);
  };
  const diP1Gametes = getDiGametes(dip1A, dip1B);
  const diP2Gametes = getDiGametes(dip2A, dip2B);
  const diOffspring: Array<{ row: number; col: number; a: Allele; b: Allele; c: Allele; d: Allele }> = [];
  for (let r = 0; r < diP2Gametes.length; r++) for (let c = 0; c < diP1Gametes.length; c++) {
    const [a, b] = diP1Gametes[c], [cc, d] = diP2Gametes[r];
    diOffspring.push({ row: r, col: c, a, b, c: cc, d });
  }

  const diPhen = (a: Allele, b: Allele, c: Allele, d: Allele) => {
    const domA = a === TRAITS[0].domAllele || b === TRAITS[0].domAllele;
    const domB = c === traitB.domAllele || d === traitB.domAllele;
    return domA && domB ? '++' : domA ? '+−' : domB ? '−+' : '−−';
  };

  const diCounts: Record<string, number> = { '++': 0, '+−': 0, '−+': 0, '−−': 0 };
  for (const { a, b, c, d } of diOffspring) diCounts[diPhen(a, c, b, d)]++;

  const cellColor = (g: Genotype) => {
    if (g[0] === trait.domAllele && g[1] === trait.domAllele) return '#1a3a1a'; // homozygous dominant
    if (g[0] === trait.recAllele && g[1] === trait.recAllele) return '#3a1a1a'; // homozygous recessive
    return '#1a2a3a'; // heterozygous
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <div className="flex gap-1">
          {(['mono', 'di'] as const).map(t => (
            <button key={t} onClick={() => setCrossType(t)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${crossType === t ? 'bg-green-500/20 border-green-500/50 text-green-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
              {t === 'mono' ? 'Monohybrid' : 'Dihybrid'} Cross
            </button>
          ))}
        </div>
        {crossType === 'mono' && (
          <select value={traitIdx} onChange={e => { setTraitIdx(+e.target.value); setParent1([TRAITS[+e.target.value].domAllele, TRAITS[+e.target.value].recAllele]); setParent2([TRAITS[+e.target.value].domAllele, TRAITS[+e.target.value].recAllele]); }}
            className="bg-slate-900 border border-slate-700 text-slate-300 rounded-lg px-3 py-1.5 text-sm outline-none">
            {TRAITS.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
          </select>
        )}
      </div>

      {crossType === 'mono' ? (
        <div className="space-y-4">
          {/* Parent selectors */}
          <div className="grid grid-cols-2 gap-4">
            {[{ label: 'Parent 1', val: parent1, set: setParent1 }, { label: 'Parent 2', val: parent2, set: setParent2 }].map(({ label, val, set }) => (
              <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
                <div className="text-xs text-slate-400 mb-2">{label} Genotype</div>
                <div className="flex gap-2">
                  {makeOptions(trait).map(opt => (
                    <button key={display(opt)} onClick={() => set(opt)}
                      className={`flex-1 py-2 rounded-lg text-sm font-mono font-bold border transition-colors ${display(val) === display(opt) ? 'bg-green-500/20 border-green-500/50 text-green-300' : 'border-slate-700 text-slate-500 hover:text-white'}`}>
                      {display(opt)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Punnett Square */}
          <div className="bg-slate-900/40 rounded-xl p-4 border border-slate-800">
            <div className="text-xs text-slate-400 mb-3 text-center">Punnett Square: {display(parent1)} × {display(parent2)}</div>
            <div className="flex justify-center">
              <div className="inline-block">
                <table className="border-collapse">
                  <thead>
                    <tr>
                      <td className="w-10 h-10" />
                      {monoG1.map((a, i) => (
                        <td key={i} className="w-16 h-10 text-center text-green-400 font-mono font-bold text-lg">{a}</td>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {monoG2.map((rowAllele, r) => (
                      <tr key={r}>
                        <td className="w-10 text-center text-green-400 font-mono font-bold text-lg">{rowAllele}</td>
                        {monoG1.map((colAllele, c) => {
                          const offspring: Genotype = [colAllele, rowAllele].sort((x, y) => x < y ? 1 : -1) as Genotype;
                          return (
                            <td key={c} className="w-16 h-14 text-center border border-slate-700/50 rounded-lg" style={{ backgroundColor: cellColor(offspring) }}>
                              <div className="font-mono font-bold text-base text-white">{display(offspring)}</div>
                              <div className="text-xs text-slate-400 leading-tight">{getPhenotype(offspring, trait) === 'dominant' ? trait.domAllele.toUpperCase() : trait.recAllele.toLowerCase()}</div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
              <div className="text-xs text-slate-400 mb-2 font-semibold">Phenotype Ratio</div>
              <div className="flex gap-2">
                <div className="flex-1 bg-green-900/30 rounded-lg p-2 text-center border border-green-800/30">
                  <div className="text-green-300 font-bold">{monoCounts.dominant}/4</div>
                  <div className="text-xs text-slate-500">{trait.dominant}</div>
                </div>
                <div className="flex-1 bg-red-900/30 rounded-lg p-2 text-center border border-red-800/30">
                  <div className="text-red-300 font-bold">{monoCounts.recessive}/4</div>
                  <div className="text-xs text-slate-500">{trait.recessive}</div>
                </div>
              </div>
            </div>
            <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-800">
              <div className="text-xs text-slate-400 mb-2 font-semibold">Genotype Ratio</div>
              <div className="flex flex-col gap-1">
                {(['++', '+-', '--'] as const).map(t => {
                  const count = monoOffspring.filter(g => {
                    if (t === '++') return g[0] === trait.domAllele && g[1] === trait.domAllele;
                    if (t === '+-') return g[0] !== g[1];
                    return g[0] === trait.recAllele && g[1] === trait.recAllele;
                  }).length;
                  const label = t === '++' ? display([trait.domAllele, trait.domAllele]) : t === '+-' ? display([trait.domAllele, trait.recAllele]) : display([trait.recAllele, trait.recAllele]);
                  return count > 0 ? (
                    <div key={t} className="flex justify-between text-xs">
                      <span className="font-mono text-slate-300">{label}</span>
                      <span className="text-slate-400">{count}/4</span>
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-sm text-slate-400 text-center bg-slate-900/40 rounded-xl p-3 border border-slate-800">
            Dihybrid cross: {TRAITS[0].name} ({TRAITS[0].domAllele}/{TRAITS[0].recAllele}) × {traitB.name} ({traitB.domAllele}/{traitB.recAllele}) — Classic 9:3:3:1 ratio for independent assortment
          </div>
          <div className="overflow-x-auto">
            <div className="inline-block min-w-full">
              <table className="border-collapse text-xs">
                <thead>
                  <tr>
                    <td className="w-14 h-10 bg-slate-900" />
                    {diP1Gametes.map((g, i) => (
                      <td key={i} className="w-16 h-10 text-center text-green-400 font-mono font-bold bg-slate-900 border border-slate-800">{g[0]+g[1]}</td>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {diP2Gametes.map((rowG, r) => (
                    <tr key={r}>
                      <td className="w-14 text-center text-green-400 font-mono font-bold bg-slate-900 border border-slate-800">{rowG[0]+rowG[1]}</td>
                      {diP1Gametes.map((colG, c) => {
                        const ph = diPhen(colG[0], rowG[0], colG[1], rowG[1]);
                        const bgColor = ph === '++' ? '#1a2e1a' : ph === '+−' ? '#1a2a1a' : ph === '−+' ? '#1a1a2e' : '#2e1a1a';
                        const textColor = ph === '++' ? '#4ade80' : ph === '+−' ? '#86efac' : ph === '−+' ? '#93c5fd' : '#fca5a5';
                        return (
                          <td key={c} className="w-16 h-14 text-center border border-slate-700/50" style={{ backgroundColor: bgColor }}>
                            <div className="font-mono text-xs font-bold leading-tight" style={{ color: textColor }}>
                              {colG[0]}{rowG[0]}{colG[1]}{rowG[1]}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { key: '++', label: 'Dom A, Dom B', count: diCounts['++'], color: '#4ade80', bg: '#1a2e1a' },
              { key: '+−', label: 'Dom A, Rec B', count: diCounts['+−'], color: '#86efac', bg: '#1a2a1a' },
              { key: '−+', label: 'Rec A, Dom B', count: diCounts['−+'], color: '#93c5fd', bg: '#1a1a2e' },
              { key: '−−', label: 'Rec A, Rec B', count: diCounts['−−'], color: '#fca5a5', bg: '#2e1a1a' },
            ].map(({ key, label, count, color, bg }) => (
              <div key={key} className="rounded-xl p-3 border border-slate-700 text-center" style={{ backgroundColor: bg }}>
                <div className="font-bold" style={{ color }}>{count}/{diP1Gametes.length * diP2Gametes.length}</div>
                <div className="text-xs text-slate-500 mt-1 leading-tight">{label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <LabReport
        labTitle="Mendelian Genetics"
        aim="To predict offspring ratios from a genetic cross."
        theory="Each parent passes on one allele per gene. A dominant allele masks a recessive one."
        apparatus={['Punnett square']}
        observations={[
          { label: 'Cross', value: crossType === 'mono' ? `Monohybrid, ${trait.name}: ${display(parent1)} × ${display(parent2)}` : `Dihybrid: ${display(dip1A)}${display(dip1B)} × ${display(dip2A)}${display(dip2B)}` },
          { label: 'Phenotype ratio', value: crossType === 'mono' ? `${monoCounts.dominant} dominant : ${monoCounts.recessive} recessive` : `${diCounts['++']} : ${diCounts['+−']} : ${diCounts['−+']} : ${diCounts['−−']}` },
        ]}
        conclusion="The ratio follows from the random combination of parental alleles."
      />
    </div>
  );
}
