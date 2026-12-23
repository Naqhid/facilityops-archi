import { useCallback, useEffect, useRef, useState } from 'react';
import { reportApi } from '../api/reports';
import type { ReportResponse, ReportSlug } from '../types/report';
import { getErrorMessage } from '../utils/errors';

export interface ReportState<T> {
  data: ReportResponse<T> | null;
  loading: boolean;
  error: string | null;
  page: number;
  size: number;
  filters: Record<string, string>;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
  /** Merges filter values. An empty string removes that filter. */
  updateFilters: (patch: Record<string, string>) => void;
  resetFilters: () => void;
  reload: () => void;
}

/** Loads one page of a report from the backend and keeps its page, page size and filters. */
export function useReport<T>(slug: ReportSlug): ReportState<T> {
  const [page, setPage] = useState(0);
  const [size, setSizeState] = useState(25);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<{ data: ReportResponse<T> | null; loading: boolean; error: string | null }>({
    data: null,
    loading: true,
    error: null,
  });
  const latestRequest = useRef(0);
  const filtersKey = JSON.stringify(filters);

  useEffect(() => {
    const requestId = ++latestRequest.current;
    setState((current) => ({ ...current, loading: true, error: null }));
    reportApi
      .fetch<T>(slug, { page, size, ...filters })
      .then((data) => {
        // Ignore answers that arrive after a newer request was started.
        if (requestId === latestRequest.current) setState({ data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (requestId === latestRequest.current) {
          setState({ data: null, loading: false, error: getErrorMessage(error) });
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, page, size, filtersKey, reloadToken]);

  // After a filter change that leaves fewer pages, step back to the last page.
  useEffect(() => {
    if (!state.loading && state.data && state.data.content.length === 0 && page > 0) {
      setPage((current) => Math.max(0, current - 1));
    }
  }, [state.loading, state.data, page]);

  const setSize = useCallback((value: number) => {
    setSizeState(value);
    setPage(0);
  }, []);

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

  const resetFilters = useCallback(() => {
    setFilters({});
    setPage(0);
  }, []);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  return { ...state, page, size, filters, setPage, setSize, updateFilters, resetFilters, reload };
}
