import { Building2, DoorOpen, Layers, Network, Package } from 'lucide-react';
import { useState } from 'react';
import { fetchDashboardSummary } from '../api/dashboard';
import Badge from '../components/Badge';
import PageHeader from '../components/PageHeader';
import { ErrorState } from '../components/States';
import StatCard from '../components/StatCard';
import { useAuth } from '../hooks/useAuth';
import { useLoad } from '../hooks/useLoad';
import type { AssetStatus } from '../types/asset';
import type { BadgeTone } from '../types/common';
import { ASSET_STATUS_TONE, ASSET_STATUSES } from '../utils/options';

// Full class names so Tailwind can detect them.
const BAR_COLORS: Record<BadgeTone, string> = {
  green: 'bg-emerald-500',
  blue: 'bg-sky-500',
  amber: 'bg-amber-500',
  red: 'bg-rose-500',
  slate: 'bg-slate-400',
  violet: 'bg-violet-500',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const { data, loading, error } = useLoad(fetchDashboardSummary, [attempt]);

  const value = (pick: 'departments' | 'buildings' | 'floors' | 'rooms' | 'assets') => (data ? data[pick] : null);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user?.fullName.split(' ')[0] ?? ''}`}
        description="An overview of your facilities and assets."
      />

      {error ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Departments" value={value('departments')} icon={Network} color="violet" to="/departments" />
            <StatCard label="Buildings" value={value('buildings')} icon={Building2} color="indigo" to="/buildings" />
            <StatCard label="Floors" value={value('floors')} icon={Layers} color="sky" to="/floors" />
            <StatCard label="Rooms" value={value('rooms')} icon={DoorOpen} color="emerald" to="/rooms" />
            <StatCard label="Assets" value={value('assets')} icon={Package} color="amber" to="/assets" />
          </div>

          <section className="card mt-6 p-5">
            <h2 className="text-base font-semibold text-slate-900">Assets by status</h2>
            <p className="mt-0.5 text-sm text-slate-500">Share of the asset register in each status.</p>

            <ul className="mt-5 space-y-4">
              {ASSET_STATUSES.map((option) => {
                const status = option.value as AssetStatus;
                const count = data?.assetsByStatus[status] ?? 0;
                const percent = data && data.assets > 0 ? Math.round((count / data.assets) * 100) : 0;
                return (
                  <li key={status}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <Badge tone={ASSET_STATUS_TONE[status]}>{option.label}</Badge>
                      <span className="text-slate-600">
                        {loading && !data ? '…' : `${count} (${percent}%)`}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${BAR_COLORS[ASSET_STATUS_TONE[status]]}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
