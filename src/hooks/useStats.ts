import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage, isAbortError } from '../api/client';
import { fetchStats } from '../api/todos';
import type { TodoStats } from '../types';

export function useStats() {
  const [stats, setStats] = useState<TodoStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10_000);

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchStats({ signal: controller.signal });
        if (!disposed && !controller.signal.aborted) setStats(data);
      } catch (err) {
        if (disposed) return;
        if (timedOut) {
          setError('请求超时，请重试');
          return;
        }
        if (controller.signal.aborted || isAbortError(err)) return;
        setError(getErrorMessage(err));
      } finally {
        clearTimeout(timeoutId);
        if (!disposed && (!controller.signal.aborted || timedOut)) setLoading(false);
      }
    }

    void load();
    return () => {
      disposed = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { stats, loading, error, reload };
}
