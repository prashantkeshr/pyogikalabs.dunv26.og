import { Link } from 'react-router-dom';
import { LABS, type Lab } from '@/data/labs';
import CONTENT from '@/data/labContent.json';
import NOTES from '@/data/labNotes.json';
import { SUBJECTS } from '@/data/subjects';
import { FORMULA_LABS } from '@/labs';

interface Content {
  aim: string;
  theory: string;
  apparatus?: string[];
  variables?: { name: string; desc: string }[];
}

/** Written explanation and related labs shown under each simulation. */
export default function LabAbout({ lab }: { lab: Lab }) {
  const c: Content | undefined = (CONTENT as Record<string, Content>)[lab.id] ?? FORMULA_LABS[lab.id];
  const sameSubject = LABS.filter(l => l.available && l.subject === lab.subject);
  const at = sameSubject.findIndex(l => l.id === lab.id);
  const related = [1, 2, 3, 4].map(n => sameSubject[(at + n) % sameSubject.length]);

  const note = (NOTES as Record<string, string>)[lab.id];

  return (
    <article className="mt-10 space-y-6 text-sm text-slate-400 leading-relaxed">
      {c && (
        <>
          <section>
            <h2 className="font-head font-bold text-white text-lg mb-2">About the {lab.title} experiment</h2>
            <p>{c.aim}</p>
          </section>
          <section>
            <h2 className="font-head font-semibold text-white mb-2">Theory and formulas</h2>
            <p className="whitespace-pre-line">{c.theory}</p>
            {note && <p className="mt-3">{note}</p>}
          </section>
          {c.apparatus && (
            <section>
              <h2 className="font-head font-semibold text-white mb-2">Apparatus</h2>
              <ul className="list-disc pl-5">{c.apparatus.map(a => <li key={a}>{a}</li>)}</ul>
            </section>
          )}
          {c.variables && (
            <section>
              <h2 className="font-head font-semibold text-white mb-2">Variables</h2>
              <ul className="list-disc pl-5">{c.variables.map(v => <li key={v.name}><span className="text-slate-300">{v.name}:</span> {v.desc}</li>)}</ul>
            </section>
          )}
        </>
      )}
      <nav aria-label="Related labs">
        <h2 className="font-head font-semibold text-white mb-2">Related {SUBJECTS[lab.subject].label} labs</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {related.map(l => <li key={l.id}><Link to={`/lab/${l.id}`} className="text-orange-400 hover:text-orange-300">{l.title}</Link></li>)}
        </ul>
      </nav>
    </article>
  );
}
