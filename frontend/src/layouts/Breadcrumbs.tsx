import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { NAV_ITEMS } from '../routes/navigation';

/** Home > Section > Page, derived from the navigation config and the current path. */
export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const exact = NAV_ITEMS.find((item) => item.path === pathname);
  // A details page such as /work-orders/12 belongs to the list page /work-orders.
  const parent = exact ?? NAV_ITEMS.find((item) => item.path !== '/' && pathname.startsWith(`${item.path}/`));
  const current = parent;
  if (!current) return null;

  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 sm:block">
      <ol className="flex items-center gap-1.5 text-sm text-slate-500">
        <li>
          <Link to="/" className="flex items-center hover:text-slate-900" aria-label="Home">
            <Home className="h-4 w-4" />
          </Link>
        </li>
        {current.path !== '/' && (
          <>
            <li aria-hidden="true">
              <ChevronRight className="h-4 w-4 text-slate-300" />
            </li>
            <li>{current.group}</li>
          </>
        )}
        <li aria-hidden="true">
          <ChevronRight className="h-4 w-4 text-slate-300" />
        </li>
        {exact ? (
          <li aria-current="page" className="truncate font-medium text-slate-900">
            {current.label}
          </li>
        ) : (
          <>
            <li>
              <Link to={current.path} className="hover:text-slate-900">
                {current.label}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-4 w-4 text-slate-300" />
            </li>
            <li aria-current="page" className="font-medium text-slate-900">
              Details
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}
