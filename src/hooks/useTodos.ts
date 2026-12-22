import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage, isAbortError } from '../api/client';
import {
  createTodo as apiCreateTodo,
  deleteTodo as apiDeleteTodo,
  fetchTodos,
  updateTodo as apiUpdateTodo,
} from '../api/todos';
import type { Todo, TodoFilter, TodoInput } from '../types';

interface UseTodosOptions {
  projectId?: number;
  filter?: TodoFilter;
  includeArchived?: boolean;
}

export function useTodos({
  projectId,
  filter = 'all',
  includeArchived = false,
}: UseTodosOptions = {}) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [updatingIds, setUpdatingIds] = useState<Set<number>>(() => new Set());
  const [deletingIds, setDeletingIds] = useState<Set<number>>(() => new Set());
  const [reloadKey, setReloadKey] = useState(0);

  const mountedRef = useRef(true);
  const submittingRef = useRef(false);
  const updatingRef = useRef(new Set<number>());
  const deletingRef = useRef(new Set<number>());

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
        const data = await fetchTodos({
          signal: controller.signal,
          filter,
          projectId,
          includeArchived,
        });
        if (!disposed && !controller.signal.aborted) setTodos(data);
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
  }, [filter, projectId, includeArchived, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const addTodo = useCallback(async (input: TodoInput): Promise<boolean> => {
    if (submittingRef.current) return false;
    submittingRef.current = true;
    setSubmitting(true);
    setMutationError(null);
    try {
      const created = await apiCreateTodo(input);
      if (mountedRef.current) setTodos((prev) => [...prev, created]);
      return true;
    } catch (err) {
      if (mountedRef.current) setMutationError(getErrorMessage(err));
      return false;
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  }, []);

  const toggleTodo = useCallback(async (todo: Todo): Promise<boolean> => {
    if (updatingRef.current.has(todo.id)) return false;
    updatingRef.current.add(todo.id);
    setUpdatingIds(new Set(updatingRef.current));
    setMutationError(null);
    try {
      const updated = await apiUpdateTodo(todo.id, {
        text: todo.text,
        projectId: todo.projectId,
        priority: todo.priority,
        dueDate: todo.dueDate,
        completed: !todo.completed,
      });
      if (mountedRef.current) {
        setTodos((prev) => prev.map((item) => (item.id === todo.id ? updated : item)));
      }
      return true;
    } catch (err) {
      if (mountedRef.current) setMutationError(getErrorMessage(err));
      return false;
    } finally {
      updatingRef.current.delete(todo.id);
      if (mountedRef.current) setUpdatingIds(new Set(updatingRef.current));
    }
  }, []);

  const removeTodo = useCallback(async (id: number): Promise<boolean> => {
    if (deletingRef.current.has(id)) return false;
    deletingRef.current.add(id);
    setDeletingIds(new Set(deletingRef.current));
    setMutationError(null);
    try {
      await apiDeleteTodo(id);
      if (mountedRef.current) setTodos((prev) => prev.filter((todo) => todo.id !== id));
      return true;
    } catch (err) {
      if (mountedRef.current) setMutationError(getErrorMessage(err));
      return false;
    } finally {
      deletingRef.current.delete(id);
      if (mountedRef.current) setDeletingIds(new Set(deletingRef.current));
    }
  }, []);

  const clearMutationError = useCallback(() => setMutationError(null), []);

  return {
    todos,
    loading,
    error,
    mutationError,
    submitting,
    updatingIds,
    deletingIds,
    reload,
    addTodo,
    toggleTodo,
    removeTodo,
    clearMutationError,
  };
}
