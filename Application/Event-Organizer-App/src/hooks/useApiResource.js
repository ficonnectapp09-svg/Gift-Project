import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Reusable hook for loading API resources with AbortController cancellation,
 * loading/refreshing states, and normalized error handling.
 */
export const useApiResource = (fetcher, deps = [], options = { immediate: true }) => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(options.immediate));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  const execute = useCallback(
    async ({ refreshing = false } = {}) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (refreshing) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const result = await fetcher(controller.signal);
        if (!controller.signal.aborted) {
          setData(result);
        }
        return result;
      } catch (err) {
        if (!err?.isCanceled && !controller.signal.aborted) {
          setError(err?.message || 'Failed to load data.');
        }
        return null;
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  );

  useEffect(() => {
    if (options.immediate !== false) {
      execute();
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [execute, options.immediate]);

  const refetch = useCallback(() => execute({ refreshing: false }), [execute]);
  const refresh = useCallback(() => execute({ refreshing: true }), [execute]);

  return {
    data,
    setData,
    isLoading,
    isRefreshing,
    error,
    refetch,
    refresh,
  };
};
