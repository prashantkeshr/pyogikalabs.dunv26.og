import type { Department } from '../labs';

export type Subject = Department;

// Tailwind class names are written out in full so the build keeps them.
export const SUBJECTS: Record<Subject, { label: string; color: string; icon: string; badge: string; border: string }> = {
  physics:     { label: 'Physics',        color: '#60a5fa', icon: '⚛', badge: 'bg-blue-500/10 text-blue-300 border-blue-500/25',          border: 'hover:border-blue-500/50' },
  chemistry:   { label: 'Chemistry',      color: '#fb923c', icon: '⚗', badge: 'bg-orange-500/10 text-orange-300 border-orange-500/25',    border: 'hover:border-orange-500/50' },
  biology:     { label: 'Biology',        color: '#34d399', icon: '🧬', badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25', border: 'hover:border-emerald-500/50' },
  math:        { label: 'Mathematics',    color: '#a78bfa', icon: '∑', badge: 'bg-violet-500/10 text-violet-300 border-violet-500/25',    border: 'hover:border-violet-500/50' },
  mechanical:  { label: 'Mechanical',     color: '#f87171', icon: '⚙', badge: 'bg-red-500/10 text-red-300 border-red-500/25',             border: 'hover:border-red-500/50' },
  civil:       { label: 'Civil',          color: '#fbbf24', icon: '🏗', badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',       border: 'hover:border-amber-500/50' },
  electrical:  { label: 'Electrical',     color: '#facc15', icon: '⚡', badge: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/25',    border: 'hover:border-yellow-500/50' },
  electronics: { label: 'Electronics',    color: '#22d3ee', icon: '🔌', badge: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',          border: 'hover:border-cyan-500/50' },
  chemical:    { label: 'Chemical Engg.', color: '#f472b6', icon: '🏭', badge: 'bg-pink-500/10 text-pink-300 border-pink-500/25',          border: 'hover:border-pink-500/50' },
  computer:    { label: 'Computer Sci.',  color: '#818cf8', icon: '💻', badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',    border: 'hover:border-indigo-500/50' },
  earth:       { label: 'Earth & Environment', color: '#4ade80', icon: '🌍', badge: 'bg-green-500/10 text-green-300 border-green-500/25',  border: 'hover:border-green-500/50' },
  commerce:    { label: 'Commerce & Economics', color: '#2dd4bf', icon: '📈', badge: 'bg-teal-500/10 text-teal-300 border-teal-500/25',    border: 'hover:border-teal-500/50' },
};

export const SUBJECT_IDS = Object.keys(SUBJECTS) as Subject[];
