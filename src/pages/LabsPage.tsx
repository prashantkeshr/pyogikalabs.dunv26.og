import { useSearchParams } from 'react-router-dom';
import LabsGrid from '@/components/LabsGrid';
import { LABS, type Subject } from '@/data/labs';
import { SUBJECTS } from '@/data/subjects';
import { useSEO } from '@/hooks/useSEO';

export default function LabsPage() {
  const [params] = useSearchParams();
  const q = params.get('subject') as Subject | null;
  const sub = q && q in SUBJECTS ? q : null;
  const name = sub ? `${SUBJECTS[sub].label} Labs` : null;

  useSEO({
    title: name ?? 'All Virtual Labs',
    description: `Browse ${LABS.length} free interactive labs in science, engineering, computer science and commerce.`,
    canonical: '/labs',
    keywords: 'virtual labs, science simulations, physics labs, chemistry labs, biology labs, math labs, CBSE, JEE, NEET, IGCSE, IB',
  });

  return (
    <main>
      <div className="max-w-7xl mx-auto px-4 pt-10 pb-2">
        <div className="mb-2 text-xs text-slate-600 uppercase tracking-wider font-semibold font-head">Virtual Labs</div>
        <h1 className="font-head font-bold text-white text-2xl sm:text-3xl mb-2">
          {name ?? 'All Labs'}
        </h1>
        <p className="text-slate-500 text-sm">Free interactive simulations — no login, no download.</p>
      </div>
      <LabsGrid initialSubject={sub ?? 'all'} />
    </main>
  );
}
