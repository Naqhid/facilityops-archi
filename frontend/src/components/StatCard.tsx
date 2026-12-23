import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Spinner } from './States';

export type StatColor = 'violet' | 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose' | 'cyan';

// Full class names so Tailwind can detect them.
const TILES: Record<StatColor, string> = {
  violet: 'bg-violet-100 text-violet-600',
  indigo: 'bg-indigo-100 text-indigo-600',
  sky: 'bg-sky-100 text-sky-600',
  emerald: 'bg-emerald-100 text-emerald-600',
  amber: 'bg-amber-100 text-amber-600',
  rose: 'bg-rose-100 text-rose-600',
  cyan: 'bg-cyan-100 text-cyan-600',
};

interface Props {
  label: string;
  value: number | null;
  icon: LucideIcon;
  color: StatColor;
  to: string;
}

/** Summary card on the dashboard. The whole card links to the matching master page. */
export default function StatCard({ label, value, icon: Icon, color, to }: Props) {
  return (
    <Link
      to={to}
      className="card group flex items-center gap-4 p-5 transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${TILES[color]}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold text-slate-900">
          {value === null ? <Spinner className="mt-2 h-5 w-5 text-slate-400" /> : value.toLocaleString('en-IN')}
        </p>
      </div>
    </Link>
  );
}
