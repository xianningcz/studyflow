import { memo } from 'react';
import { useTheme } from '../context/ThemeContext';
import { formatDueDate, PRIORITY_LABEL } from '../lib/tasks';
import type { Todo } from '../types';

interface TodoItemProps {
  todo: Todo;
  projectName: string;
  busy?: boolean;
  onToggle: (todo: Todo) => void | Promise<boolean>;
  onRemove: (id: number) => void | Promise<boolean>;
}

function TodoItem({ todo, projectName, busy = false, onToggle, onRemove }: TodoItemProps) {
  const { theme } = useTheme();

  return (
    <li
      className={`todo-item theme-${theme}${todo.completed ? ' done' : ''}${busy ? ' busy' : ''}`}
      aria-busy={busy}
    >
      <label className="todo-label">
        <input
          type="checkbox"
          checked={todo.completed}
          disabled={busy}
          onChange={() => {
            void onToggle(todo);
          }}
        />
        <span className="todo-main">
          <span className="todo-text">{todo.text}</span>
          <span className="task-meta">
            <span className={`priority priority-${todo.priority}`}>
              {PRIORITY_LABEL[todo.priority]}
            </span>
            <span>{projectName}</span>
            <span>{formatDueDate(todo.dueDate)}</span>
          </span>
        </span>
      </label>
      <button
        type="button"
        className="remove"
        disabled={busy}
        onClick={() => {
          void onRemove(todo.id);
        }}
        aria-label={`删除 ${todo.text}`}
      >
        {busy ? '处理中…' : '删除'}
      </button>
    </li>
  );
}

export default memo(TodoItem);
