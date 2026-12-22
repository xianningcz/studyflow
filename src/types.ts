export type Theme = 'light' | 'dark';

export type TaskPriority = 'low' | 'medium' | 'high';

export type TodoFilter = 'all' | 'active' | 'completed';

export type ProjectStatusFilter = 'active' | 'archived' | 'all';

export interface Project {
  id: number;
  name: string;
  description: string;
  archived: boolean;
  taskCount: number;
  completedCount: number;
}

export interface ProjectInput {
  name: string;
  description: string;
}

export interface Todo {
  id: number;
  projectId: number;
  text: string;
  completed: boolean;
  priority: TaskPriority;
  dueDate: string | null;
}

export interface TodoInput {
  text: string;
  projectId: number;
  priority: TaskPriority;
  dueDate: string | null;
}

export interface TodoUpdate extends TodoInput {
  completed: boolean;
}

export interface ProjectProgress {
  id: number;
  name: string;
  archived: boolean;
  total: number;
  completed: number;
  active: number;
}

export interface TodoStats {
  total: number;
  completed: number;
  active: number;
  activeProjects: number;
  archivedProjects: number;
  byProject: ProjectProgress[];
}
