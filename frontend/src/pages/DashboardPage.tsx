import {
  Activity,
  AlertCircle,
  Building2,
  CheckCheck,
  CheckCircle2,
  DoorOpen,
  Hammer,
  Layers,
  Package,
  RefreshCw,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { fetchDashboard } from '../api/dashboard';
import { ActivityLineChart, BarListChart, ChartCard, ColumnChart, DonutChart, hasData } from '../components/charts/Charts';
import PageHeader from '../components/PageHeader';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import StatCard from '../components/StatCard';
import { useAuth } from '../hooks/useAuth';
import { useLoad } from '../hooks/useLoad';
import type { ActivityEntry, DashboardTotals } from '../types/dashboard';
import {
  ASSET_STATUS_COLORS,
  PRIORITY_COLORS,
  REQUEST_STATUS_COLORS,
  WORK_ORDER_STATUS_COLORS,
  toChartData,
} from '../utils/chart';
import { formatDateTime } from '../utils/format';
import { ASSET_CATEGORIES, ASSET_STATUSES, PRIORITIES, REQUEST_STATUSES, WORK_ORDER_STATUSES } from '../utils/options';

const MONTH_CHOICES = [6, 12, 24];

/** The CANCELLED work order status cannot be reached yet, so it is labelled here for the chart only. */
const WORK_ORDER_CHART_LABELS = [...WORK_ORDER_STATUSES, { value: 'CANCELLED', label: 'Cancelled' }];

export default function DashboardPage() {
  const { user } = useAuth();
  const [months, setMonths] = useState(12);
  const [attempt, setAttempt] = useState(0);
  const { data, loading, error } = useLoad(() => fetchDashboard(months), [months, attempt]);
  const totals = data?.totals ?? null;

  const value = (pick: keyof DashboardTotals): number | null => (totals ? totals[pick] : null);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user?.fullName.split(' ')[0] ?? ''}`}
        description="Live figures from the facility database."
        actions={
          <button type="button" className="btn btn-secondary" onClick={() => setAttempt((n) => n + 1)} disabled={loading}>
            {loading ? <Spinner /> : <RefreshCw className="h-4 w-4" />}
            Refresh
          </button>
        }
      />

      {error && !data ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
        </div>
      ) : (
        <div className="space-y-8">
          <Section title="Facilities">
            <StatCard label="Buildings" value={value('buildings')} icon={Building2} color="indigo" to="/buildings" />
            <StatCard label="Floors" value={value('floors')} icon={Layers} color="sky" to="/floors" />
            <StatCard label="Rooms" value={value('rooms')} icon={DoorOpen} color="emerald" to="/rooms" />
            <StatCard label="Employees" value={value('employees')} icon={Users} color="violet" to="/employees" />
          </Section>

          <Section title="Assets">
            <StatCard label="Total assets" value={value('assets')} icon={Package} color="indigo" to="/assets" />
            <StatCard label="Available" value={value('availableAssets')} icon={CheckCircle2} color="emerald" to="/assets" />
            <StatCard label="Assigned" value={value('assignedAssets')} icon={UserCheck} color="sky" to="/assignments" />
            <StatCard label="Under maintenance" value={value('assetsUnderMaintenance')} icon={Wrench} color="amber" to="/assets" />
          </Section>

          <Section title="Maintenance">
            <StatCard label="Open requests" value={value('openRequests')} icon={AlertCircle} color="rose" to="/maintenance-requests" />
            <StatCard label="Work orders in progress" value={value('inProgressWorkOrders')} icon={Hammer} color="amber" to="/work-orders" />
            <StatCard label="Work orders completed" value={value('completedWorkOrders')} icon={CheckCheck} color="cyan" to="/work-orders" />
          </Section>

          {data && (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ChartCard
                  title="Asset status"
                  subtitle="All assets by current status"
                  empty={!hasData(toChartData(data.assetsByStatus, ASSET_STATUSES))}
                >
                  <DonutChart data={toChartData(data.assetsByStatus, ASSET_STATUSES, ASSET_STATUS_COLORS)} />
                </ChartCard>

                <ChartCard
                  title="Assets by category"
                  subtitle="Number of assets in each category"
                  empty={!hasData(toChartData(data.assetsByCategory, ASSET_CATEGORIES))}
                >
                  <BarListChart data={toChartData(data.assetsByCategory, ASSET_CATEGORIES)} />
                </ChartCard>

                <ChartCard
                  title="Maintenance requests by priority"
                  empty={!hasData(toChartData(data.requestsByPriority, PRIORITIES))}
                >
                  <ColumnChart data={toChartData(data.requestsByPriority, PRIORITIES, PRIORITY_COLORS)} />
                </ChartCard>

                <ChartCard
                  title="Maintenance requests by status"
                  empty={!hasData(toChartData(data.requestsByStatus, REQUEST_STATUSES))}
                >
                  <DonutChart data={toChartData(data.requestsByStatus, REQUEST_STATUSES, REQUEST_STATUS_COLORS)} />
                </ChartCard>

                <ChartCard
                  title="Work orders by status"
                  empty={!hasData(toChartData(data.workOrdersByStatus, WORK_ORDER_CHART_LABELS))}
                >
                  <ColumnChart
                    data={toChartData(data.workOrdersByStatus, WORK_ORDER_CHART_LABELS, WORK_ORDER_STATUS_COLORS)}
                  />
                </ChartCard>

                <RecentActivity entries={data.recentActivity} />
              </div>

              <section className="card p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Monthly maintenance activity</h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      Requests created, and work orders created and completed, per month
                    </p>
                  </div>
                  <select
                    value={months}
                    onChange={(event) => setMonths(Number(event.target.value))}
                    className="input w-full sm:w-auto"
                    aria-label="Months shown"
                  >
                    {MONTH_CHOICES.map((choice) => (
                      <option key={choice} value={choice}>
                        Last {choice} months
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-4">
                  <ActivityLineChart data={data.monthlyActivity} />
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    </section>
  );
}

/** The latest rows of the activity log, written by the stored procedures and the maintenance services. */
function RecentActivity({ entries }: { entries: ActivityEntry[] }) {
  return (
    <section className="card p-5">
      <div className="flex items-center gap-2">
        <Activity className="h-4 w-4 text-indigo-600" />
        <h2 className="text-base font-semibold text-slate-900">Recent activity</h2>
      </div>
      {entries.length === 0 ? (
        <EmptyState title="No activity yet" message="Actions such as assigning assets or creating work orders appear here." />
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {entries.map((entry) => (
            <li key={entry.activityId} className="py-2.5">
              <p className="text-sm text-slate-800">{entry.description}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {formatDateTime(entry.createdAt)} · {entry.performedBy}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
