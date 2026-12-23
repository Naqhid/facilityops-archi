import { useCallback, useEffect, useRef, useState } from 'react';
import type { ListQuery, PageResponse, SortState } from '../types/common';
import { getErrorMessage } from '../utils/errors';
import { useDebounce } from './useDebounce';

interface Options {
  defaultSort: SortState;
  /**
   * Extra sort keys appended after the user's sort (for example "departmentId,asc").
   * They make the order deterministic, so rows never repeat or vanish between pages.
   */
  tieBreakers?: string[];
  pageSize?: number;
}

/**
 * State and data loading for a server-paged table: page, page size, sort, debounced search and
 * filters. Changing sort, search, filters or page size returns to the first page.
 */
export function usePagedList<T>(fetcher: (query: ListQuery) => Promise<PageResponse<T>>, options: Options) {
  const { defaultSort, tieBreakers = [], pageSize = 10 } = options;

  const [page, setPage] = useState(0);
  const [size, setSizeState] = useState(pageSize);
  const [sort, setSort] = useState<SortState>(defaultSort);
  const [search, setSearchState] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<{ data: PageResponse<T> | null; loading: boolean; error: string | null }>({
    data: null,
    loading: true,
    error: null,
  });

  const debouncedSearch = useDebounce(search.trim(), 350);
  const latestRequest = useRef(0);
  const filtersKey = JSON.stringify(filters);

  useEffect(() => {
    const requestId = ++latestRequest.current;
    setState((current) => ({ ...current, loading: true, error: null }));

    fetcher({
      page,
      size,
      sort: [`${sort.field},${sort.direction}`, ...tieBreakers],
      q: debouncedSearch || undefined,
      ...filters,
    })
      .then((data) => {
        // Ignore answers that arrive after a newer request was started.
        if (requestId === latestRequest.current) setState({ data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (requestId === latestRequest.current) {
          setState((current) => ({ ...current, loading: false, error: getErrorMessage(error) }));
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size, sort, debouncedSearch, filtersKey, reloadToken]);

  // After deleting the last row of the last page, step back one page.
  useEffect(() => {
    if (!state.loading && state.data && state.data.content.length === 0 && page > 0) {
      setPage((current) => Math.max(0, current - 1));
    }
  }, [state.loading, state.data, page]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(0);
  }, []);

  const setSize = useCallback((value: number) => {
    setSizeState(value);
    setPage(0);
  }, []);

  const toggleSort = useCallback((field: string) => {
    setSort((current) =>
      current.field === field
        ? { field, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { field, direction: 'asc' },
    );
    setPage(0);
  }, []);

  /** Merges filter values. An empty string removes that filter. */
  const updateFilters = useCallback((patch: Record<string, string>) => {
    setFilters((current) => {
      const next = { ...current, ...patch };
      Object.keys(next).forEach((key) => {
        if (next[key] === '') delete next[key];
      });
      return next;
    });
    setPage(0);
  }, []);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  return {
    data: state.data,
    loading: state.loading,
    error: state.error,
    page,
    size,
    sort,
    search,
    filters,
    setPage,
    setSize,
    setSearch,
    toggleSort,
    updateFilters,
    reload,
  };
}
