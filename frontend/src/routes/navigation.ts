import {
  ArrowRightLeft,
  BarChart3,
  Building2,
  ClipboardCheck,
  ClipboardList,
  DoorOpen,
  FileSpreadsheet,
  FileText,
  History,
  Landmark,
  Layers,
  LayoutDashboard,
  Network,
  Package,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** Section heading in the sidebar. Also the middle breadcrumb. */
  group: string;
}

/** Single source for the sidebar menu, the breadcrumbs and the route paths. */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, group: 'Overview' },
  { label: 'Departments', path: '/departments', icon: Network, group: 'Organization' },
  { label: 'Employees', path: '/employees', icon: Users, group: 'Organization' },
  { label: 'Buildings', path: '/buildings', icon: Building2, group: 'Locations' },
  { label: 'Floors', path: '/floors', icon: Layers, group: 'Locations' },
  { label: 'Rooms', path: '/rooms', icon: DoorOpen, group: 'Locations' },
  { label: 'Assets', path: '/assets', icon: Package, group: 'Assets' },
  { label: 'Asset Assignment', path: '/assignments', icon: ArrowRightLeft, group: 'Assets' },
  { label: 'Assignment History', path: '/assignment-history', icon: History, group: 'Assets' },
  { label: 'Maintenance Requests', path: '/maintenance-requests', icon: Wrench, group: 'Maintenance' },
  { label: 'Work Orders', path: '/work-orders', icon: ClipboardList, group: 'Maintenance' },
  { label: 'Asset Register', path: '/reports/asset-register', icon: FileSpreadsheet, group: 'Reports' },
  { label: 'Assignment Report', path: '/reports/asset-assignments', icon: FileText, group: 'Reports' },
  { label: 'Request Report', path: '/reports/maintenance-requests', icon: ClipboardCheck, group: 'Reports' },
  { label: 'Work Order Report', path: '/reports/work-orders', icon: BarChart3, group: 'Reports' },
  { label: 'Building Summary', path: '/reports/building-summary', icon: Landmark, group: 'Reports' },
];

export const NAV_GROUPS: string[] = Array.from(new Set(NAV_ITEMS.map((item) => item.group)));
