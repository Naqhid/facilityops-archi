import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonthlyActivity } from '../../types/dashboard';
import { monthLabel, type ChartDatum } from '../../utils/chart';
import { EmptyState } from '../States';

/** Animations are off on purpose: the dashboard should appear without decorative movement. */
const NO_ANIMATION = { isAnimationActive: false } as const;
const AXIS_STYLE = { fontSize: 12, fill: '#64748b' };
const CHART_HEIGHT = 260;

/** White card with a title, used around every chart. Shows an empty state when there is nothing to plot. */
export function ChartCard({
  title,
  subtitle,
  empty,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  empty?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card p-5 ${className ?? ''}`}>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      <div className="mt-4">
        {empty ? <EmptyState title="No data yet" message="This chart fills in as records are added." /> : children}
      </div>
    </section>
  );
}

export const hasData = (data: ChartDatum[]): boolean => data.some((d) => d.value > 0);

/** Doughnut chart with a legend. Values of zero are left out (they would draw an empty slice). */
export function DonutChart({ data }: { data: ChartDatum[] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div role="img" aria-label={`Distribution chart, ${total} in total`}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <PieChart>
          <Pie
            data={data.filter((d) => d.value > 0)}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={2}
            {...NO_ANIMATION}
          >
            {data
              .filter((d) => d.value > 0)
              .map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
          </Pie>
          <Tooltip />
          <Legend verticalAlign="bottom" iconType="circle" iconSize={8} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Vertical columns, one colour per bar. */
export function ColumnChart({ data }: { data: ChartDatum[] }) {
  return (
    <div role="img" aria-label="Column chart">
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={AXIS_STYLE} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={AXIS_STYLE} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: '#f1f5f9' }} />
          <Bar dataKey="value" name="Count" radius={[4, 4, 0, 0]} maxBarSize={48} {...NO_ANIMATION}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal bars: suited to many categories with longer names. */
export function BarListChart({ data }: { data: ChartDatum[] }) {
  return (
    <div role="img" aria-label="Bar chart">
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
          <XAxis type="number" allowDecimals={false} tick={AXIS_STYLE} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={96} tick={AXIS_STYLE} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: '#f1f5f9' }} />
          <Bar dataKey="value" name="Count" radius={[0, 4, 4, 0]} barSize={16} {...NO_ANIMATION}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Three lines over the months: requests created, work orders created and work orders completed. */
export function ActivityLineChart({ data }: { data: MonthlyActivity[] }) {
  const rows = data.map((m) => ({ ...m, label: monthLabel(m.month) }));
  return (
    <div role="img" aria-label="Monthly maintenance activity chart">
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={rows} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={AXIS_STYLE} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={AXIS_STYLE} tickLine={false} axisLine={false} />
          <Tooltip />
          <Legend verticalAlign="bottom" iconType="circle" iconSize={8} />
          <Line type="monotone" dataKey="requestsCreated" name="Requests created" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} {...NO_ANIMATION} />
          <Line type="monotone" dataKey="workOrdersCreated" name="Work orders created" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} {...NO_ANIMATION} />
          <Line type="monotone" dataKey="workOrdersCompleted" name="Work orders completed" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} {...NO_ANIMATION} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
