import { Link } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { SUBJECTS, SUBJECT_IDS } from '@/data/subjects';

export default function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-surface">
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid sm:grid-cols-3 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 font-head font-semibold text-white mb-3">
              <span className="p-1.5 rounded-lg bg-orange-500/15 border border-orange-500/25">
                <FlaskConical size={16} className="text-orange-400" />
              </span>
              Prayogika
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
              प्रायोगिका — Free interactive science and engineering labs for school, JEE/NEET, B.Tech and Diploma students. No login. No cost.
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">Labs</div>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/lab/pendulum" className="hover:text-white transition-colors">Pendulum Lab</Link></li>
              <li><Link to="/lab/wave-interference" className="hover:text-white transition-colors">Wave Interference</Link></li>
              <li><Link to="/lab/molecule-vsepr" className="hover:text-white transition-colors">Molecular VSEPR</Link></li>
              <li><Link to="/lab/periodic-table" className="hover:text-white transition-colors">Periodic Table</Link></li>
            </ul>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">Subjects</div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {SUBJECT_IDS.map(id => <li key={id}><Link to={`/labs?subject=${id}`} style={{ color: SUBJECTS[id].color }} className="opacity-70 hover:opacity-100 transition-opacity">{SUBJECTS[id].label}</Link></li>)}
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-6 flex flex-wrap gap-4 justify-between items-center text-xs text-slate-600">
          <span>© 2026 Prayogika · <a href="https://dhurta.org" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-white transition-colors">Dhurta.Org</a> · <a href="https://senses.dhurta.org" target="_blank" rel="noopener" className="text-slate-500 hover:text-white transition-colors" title="Free photos, videos, music and 3D models">Senses</a></span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block animate-pulse"></span>
            Free forever · No login required
          </span>
        </div>
      </div>
    </footer>
  );
}
