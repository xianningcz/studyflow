import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage, isAbortError } from '../api/client';
import {
  createProject as apiCreateProject,
  deleteProject as apiDeleteProject,
  fetchProjects,
  updateProject as apiUpdateProject,
} from '../api/projects';
import type { Project, ProjectInput, ProjectStatusFilter } from '../types';

interface UseProjectsOptions {
  status?: ProjectStatusFilter;
}

export function useProjects({ status = 'active' }: UseProjectsOptions = {}) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const mountedRef = useRef(true);
  const submittingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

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
        const data = await fetchProjects({ signal: controller.signal, status });
        if (!disposed && !controller.signal.aborted) setProjects(data);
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
  }, [status, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const createProject = useCallback(async (input: ProjectInput): Promise<boolean> => {
    if (submittingRef.current) return false;
    submittingRef.current = true;
    setSubmitting(true);
    setMutationError(null);
    try {
      const created = await apiCreateProject(input);
      if (mountedRef.current) setProjects((prev) => [created, ...prev]);
      return true;
    } catch (err) {
      if (mountedRef.current) setMutationError(getErrorMessage(err));
      return false;
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  }, []);

  const updateProject = useCallback(
    async (id: number, input: ProjectInput & { archived: boolean }): Promise<boolean> => {
      if (submittingRef.current) return false;
      submittingRef.current = true;
      setSubmitting(true);
      setMutationError(null);
      try {
        const updated = await apiUpdateProject(id, input);
        if (mountedRef.current) {
          setProjects((prev) => {
            if (status === 'active' && updated.archived) {
              return prev.filter((project) => project.id !== id);
            }
            if (status === 'archived' && !updated.archived) {
              return prev.filter((project) => project.id !== id);
            }
            return prev.map((project) => (project.id === id ? updated : project));
          });
        }
        return true;
      } catch (err) {
        if (mountedRef.current) setMutationError(getErrorMessage(err));
        return false;
      } finally {
        submittingRef.current = false;
        if (mountedRef.current) setSubmitting(false);
      }
    },
    [status],
  );

  const deleteProject = useCallback(async (id: number): Promise<boolean> => {
    if (submittingRef.current) return false;
    submittingRef.current = true;
    setSubmitting(true);
    setMutationError(null);
    try {
      await apiDeleteProject(id);
      if (mountedRef.current) setProjects((prev) => prev.filter((project) => project.id !== id));
      return true;
    } catch (err) {
      if (mountedRef.current) setMutationError(getErrorMessage(err));
      return false;
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  }, []);

  const clearMutationError = useCallback(() => setMutationError(null), []);

  return {
    projects,
    loading,
    error,
    mutationError,
    submitting,
    reload,
    createProject,
    updateProject,
    deleteProject,
    clearMutationError,
  };
}
