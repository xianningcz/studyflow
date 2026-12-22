import type { Project, ProjectInput, ProjectStatusFilter } from '../types';
import { ApiError, isRecord, requestJson } from './client';

function parseProject(value: unknown): Project {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.name !== 'string' ||
    typeof value.description !== 'string' ||
    typeof value.archived !== 'boolean' ||
    typeof value.taskCount !== 'number' ||
    typeof value.completedCount !== 'number'
  ) {
    throw new ApiError('parse', '项目数据结构不符合要求');
  }
  return {
    id: value.id,
    name: value.name,
    description: value.description,
    archived: value.archived,
    taskCount: value.taskCount,
    completedCount: value.completedCount,
  };
}

export async function fetchProjects(
  options: { signal?: AbortSignal; status?: ProjectStatusFilter } = {},
): Promise<Project[]> {
  const status = options.status ?? 'all';
  const query = status === 'all' ? '' : `?status=${encodeURIComponent(status)}`;
  const data = await requestJson(`/projects${query}`, { signal: options.signal });
  if (!Array.isArray(data)) throw new ApiError('parse', '项目列表不是数组');
  return data.map(parseProject);
}

export async function createProject(input: ProjectInput): Promise<Project> {
  return parseProject(await requestJson('/projects', { method: 'POST', body: input }));
}

export async function updateProject(
  id: number,
  input: ProjectInput & { archived: boolean },
): Promise<Project> {
  return parseProject(await requestJson(`/projects/${id}`, { method: 'PUT', body: input }));
}

export async function deleteProject(id: number): Promise<void> {
  await requestJson(`/projects/${id}`, { method: 'DELETE' });
}
