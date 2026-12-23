/** Mirrors com.facilityops.common.PageResponse. `page` is 0-based. */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Mirrors com.facilityops.common.ApiError. */
export interface ApiErrorBody {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}

/**
 * Query string for list endpoints. `sort` entries look like "name,asc" and are sent as
 * repeated `sort` parameters. Any other key is an endpoint-specific filter (buildingId, status, ...).
 */
export interface ListQuery {
  page: number;
  size: number;
  sort?: string[];
  q?: string;
  [key: string]: string | number | string[] | undefined;
}

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: string;
  direction: SortDirection;
}

/** State of an add/edit modal: closed (null), creating, or editing an existing item. */
export type FormTarget<T> = { mode: 'create' } | { mode: 'edit'; item: T } | null;

export type BadgeTone = 'green' | 'blue' | 'amber' | 'red' | 'slate' | 'violet';

export interface Option {
  value: string;
  label: string;
}
