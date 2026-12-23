import type { Dashboard } from '../types/dashboard';
import client from './client';

/**
 * GET /api/dashboard?months=12. One request returns all totals, chart data and recent activity,
 * calculated by SQL aggregates in the database. `months` (1 to 24) is the length of the monthly chart.
 */
export const fetchDashboard = (months = 12): Promise<Dashboard> =>
  client.get<Dashboard>('/dashboard', { params: { months } }).then((res) => res.data);
