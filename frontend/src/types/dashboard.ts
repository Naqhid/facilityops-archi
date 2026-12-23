/** Mirrors dto.dashboard.DashboardResponse. */
export interface DashboardTotals {
  buildings: number;
  floors: number;
  rooms: number;
  employees: number;
  assets: number;
  availableAssets: number;
  assignedAssets: number;
  assetsUnderMaintenance: number;
  openRequests: number;
  inProgressWorkOrders: number;
  completedWorkOrders: number;
}

/** `key` is the enum name (for example UNDER_MAINTENANCE). Every possible key is always present. */
export interface LabelCount {
  key: string;
  count: number;
}

/** `month` is yyyy-MM. */
export interface MonthlyActivity {
  month: string;
  requestsCreated: number;
  workOrdersCreated: number;
  workOrdersCompleted: number;
}

export interface ActivityEntry {
  activityId: number;
  entityType: string;
  entityId: number | null;
  action: string;
  description: string;
  performedBy: string;
  createdAt: string;
}

export interface Dashboard {
  totals: DashboardTotals;
  assetsByStatus: LabelCount[];
  assetsByCategory: LabelCount[];
  requestsByPriority: LabelCount[];
  requestsByStatus: LabelCount[];
  workOrdersByStatus: LabelCount[];
  monthlyActivity: MonthlyActivity[];
  recentActivity: ActivityEntry[];
}
