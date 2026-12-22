import { useMemo } from 'react';
import TodoItem from './TodoItem';
import { useTheme } from '../context/ThemeContext';
import type { Project, Todo } from '../types';

interface TodoListProps {
  todos: Todo[];
  projects: Project[];
  busyIds?: Set<number>;
  onToggle: (todo: Todo) => void | Promise<boolean>;
  onRemove: (id: number) => void | Promise<boolean>;
}

export default function TodoList({ todos, projects, busyIds, onToggle, onRemove }: TodoListProps) {
  const { theme } = useTheme();
  const projectNameById = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  if (todos.length === 0) {
    return <p className={`empty theme-${theme}`}>当前筛选条件下没有任务</p>;
  }

  return (
    <ul className={`todo-list theme-${theme}`}>
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          projectName={projectNameById.get(todo.projectId) ?? `项目 #${todo.projectId}`}
          busy={busyIds?.has(todo.id) ?? false}
          onToggle={onToggle}
          onRemove={onRemove}
        />
      ))}
    </ul>
  );
}
