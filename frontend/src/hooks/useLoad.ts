import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../utils/errors';

/** Runs `loader` on mount and whenever `deps` change. Stale responses are ignored. */
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string | null }>({
    data: null,
    loading: true,
    error: null,
  });
  const latest = useRef(0);

  useEffect(() => {
    const requestId = ++latest.current;
    setState((current) => ({ ...current, loading: true, error: null }));
    loader()
      .then((data) => {
        if (requestId === latest.current) setState({ data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (requestId === latest.current) setState({ data: null, loading: false, error: getErrorMessage(error) });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
