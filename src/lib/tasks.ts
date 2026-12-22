import type { TaskPriority, Todo, TodoFilter } from '../types';

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export interface TaskFilters {
  filter?: TodoFilter;
  keyword?: string;
  priority?: TaskPriority | 'all';
}

export function filterTasks(
  todos: Todo[],
  { filter = 'all', keyword = '', priority = 'all' }: TaskFilters = {},
): Todo[] {
  const needle = keyword.trim().toLowerCase();
  return todos
    .filter((todo) => {
      if (filter === 'active') return !todo.completed;
      if (filter === 'completed') return todo.completed;
      return true;
    })
    .filter((todo) => priority === 'all' || todo.priority === priority)
    .filter((todo) => needle === '' || todo.text.toLowerCase().includes(needle));
}

export function completionRate(completed: number, total: number): number {
  if (total <= 0) return 0;
  const rate = Math.round((completed / total) * 100);
  return Math.min(100, Math.max(0, rate));
}

export function formatDueDate(dueDate: string | null): string {
  return dueDate ? dueDate : '未设截止日期';
}
