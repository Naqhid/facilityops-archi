import { Building2, DoorOpen, Layers, LayoutDashboard, Network, Package, type LucideIcon } from 'lucide-react';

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
  { label: 'Buildings', path: '/buildings', icon: Building2, group: 'Locations' },
  { label: 'Floors', path: '/floors', icon: Layers, group: 'Locations' },
  { label: 'Rooms', path: '/rooms', icon: DoorOpen, group: 'Locations' },
  { label: 'Assets', path: '/assets', icon: Package, group: 'Assets' },
];

export const NAV_GROUPS: string[] = Array.from(new Set(NAV_ITEMS.map((item) => item.group)));
