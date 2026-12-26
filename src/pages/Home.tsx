import { Link } from 'react-router-dom';
import Hero from '@/components/Hero';
import { LABS } from '@/data/labs';
import { SUBJECTS, SUBJECT_IDS } from '@/data/subjects';
import LabsGrid from '@/components/LabsGrid';

export default function Home() {
  return (
    <main>
      <Hero />
      {/* Subjects stripe */}
      <div className="border-y border-slate-800 bg-surface/50">
        <div className="max-w-7xl mx-auto px-4 py-5 flex flex-wrap gap-6 items-center">
          <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold font-head">Labs for</span>
          {SUBJECT_IDS.map(id => (
            <Link key={id} to={`/labs?subject=${id}`} className="flex items-center gap-2 hover:opacity-80">
              <span className="w-2 h-2 rounded-full" style={{ background: SUBJECTS[id].color }}></span>
              <span className="text-sm font-medium font-head" style={{ color: SUBJECTS[id].color }}>{SUBJECTS[id].label}</span>
              <span className="text-xs text-slate-600">{LABS.filter(l => l.subject === id).length}</span>
            </Link>
          ))}
        </div>
      </div>
      <LabsGrid />
    </main>
  );
}
