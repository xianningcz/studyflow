import type {
  ProjectProgress,
  TaskPriority,
  Todo,
  TodoFilter,
  TodoInput,
  TodoStats,
  TodoUpdate,
} from '../types';
import { ApiError, isRecord, requestJson } from './client';

function parseTodo(value: unknown): Todo {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.projectId !== 'number' ||
    typeof value.text !== 'string' ||
    typeof value.completed !== 'boolean' ||
    (value.priority !== 'low' && value.priority !== 'medium' && value.priority !== 'high') ||
    !(value.dueDate === null || typeof value.dueDate === 'string')
  ) {
    throw new ApiError('parse', '任务数据结构不符合要求');
  }
  return {
    id: value.id,
    projectId: value.projectId,
    text: value.text,
    completed: value.completed,
    priority: value.priority as TaskPriority,
    dueDate: value.dueDate,
  };
}

function parseProjectProgress(value: unknown): ProjectProgress {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.name !== 'string' ||
    typeof value.archived !== 'boolean' ||
    typeof value.total !== 'number' ||
    typeof value.completed !== 'number' ||
    typeof value.active !== 'number'
  ) {
    throw new ApiError('parse', '项目统计结构不符合要求');
  }
  return {
    id: value.id,
    name: value.name,
    archived: value.archived,
    total: value.total,
    completed: value.completed,
    active: value.active,
  };
}

function parseStats(value: unknown): TodoStats {
  if (
    !isRecord(value) ||
    typeof value.total !== 'number' ||
    typeof value.completed !== 'number' ||
    typeof value.active !== 'number' ||
    typeof value.activeProjects !== 'number' ||
    typeof value.archivedProjects !== 'number' ||
    !Array.isArray(value.byProject)
  ) {
    throw new ApiError('parse', '统计数据不符合要求');
  }
  return {
    total: value.total,
    completed: value.completed,
    active: value.active,
    activeProjects: value.activeProjects,
    archivedProjects: value.archivedProjects,
    byProject: value.byProject.map(parseProjectProgress),
  };
}

export async function fetchTodos(
  options: {
    signal?: AbortSignal;
    filter?: TodoFilter;
    projectId?: number;
    includeArchived?: boolean;
  } = {},
): Promise<Todo[]> {
  const params = new URLSearchParams();
  if (options.filter && options.filter !== 'all') params.set('filter', options.filter);
  if (options.projectId) params.set('projectId', String(options.projectId));
  if (options.includeArchived) params.set('includeArchived', 'true');
  const query = params.toString();
  const data = await requestJson(`/todos${query ? `?${query}` : ''}`, { signal: options.signal });
  if (!Array.isArray(data)) throw new ApiError('parse', '任务列表不是数组');
  return data.map(parseTodo);
}

export async function createTodo(input: TodoInput): Promise<Todo> {
  return parseTodo(await requestJson('/todos', { method: 'POST', body: input }));
}

export async function updateTodo(id: number, input: TodoUpdate): Promise<Todo> {
  return parseTodo(await requestJson(`/todos/${id}`, { method: 'PUT', body: input }));
}

export async function deleteTodo(id: number): Promise<void> {
  await requestJson(`/todos/${id}`, { method: 'DELETE' });
}

export async function fetchStats(options: { signal?: AbortSignal } = {}): Promise<TodoStats> {
  return parseStats(await requestJson('/stats', { signal: options.signal }));
}
