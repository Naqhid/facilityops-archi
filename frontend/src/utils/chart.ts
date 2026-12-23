import type { LabelCount } from '../types/dashboard';
import type { Option } from '../types/common';
import { labelOf } from './options';

export interface ChartDatum {
  name: string;
  value: number;
  color: string;
}

/** Colours per enum key, matching the badge tones used in the tables. */
const SLATE = '#94a3b8';
const SKY = '#0ea5e9';
const AMBER = '#f59e0b';
const EMERALD = '#10b981';
const ROSE = '#f43f5e';

export const ASSET_STATUS_COLORS: Record<string, string> = {
  AVAILABLE: EMERALD,
  ASSIGNED: SKY,
  UNDER_MAINTENANCE: AMBER,
  RETIRED: SLATE,
};

export const PRIORITY_COLORS: Record<string, string> = {
  LOW: SLATE,
  MEDIUM: SKY,
  HIGH: AMBER,
  CRITICAL: ROSE,
};

export const REQUEST_STATUS_COLORS: Record<string, string> = {
  OPEN: SKY,
  IN_PROGRESS: AMBER,
  RESOLVED: EMERALD,
  CLOSED: SLATE,
};

export const WORK_ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING: AMBER,
  IN_PROGRESS: SKY,
  COMPLETED: EMERALD,
  CANCELLED: ROSE,
};

/** Categories have no natural colours, so they cycle through a palette. */
const PALETTE = ['#6366f1', '#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#14b8a6', '#94a3b8'];

/** Maps backend counts to chart rows with a readable label and a colour. */
export function toChartData(items: LabelCount[], labels: Option[], colors?: Record<string, string>): ChartDatum[] {
  return items.map((item, index) => ({
    name: labelOf(labels, item.key),
    value: item.count,
    color: colors?.[item.key] ?? PALETTE[index % PALETTE.length],
  }));
}

/** "2026-12" becomes "Dec 26". */
export function monthLabel(month: string): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}
