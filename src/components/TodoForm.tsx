import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Project, TaskPriority, TodoInput } from '../types';

interface TodoFormProps {
  projects: Project[];
  defaultProjectId?: number;
  onAdd: (input: TodoInput) => void | Promise<boolean>;
  submitting?: boolean;
}

export default function TodoForm({
  projects,
  defaultProjectId,
  onAdd,
  submitting = false,
}: TodoFormProps) {
  const [text, setText] = useState('');
  const [projectId, setProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? 0);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const busyRef = useRef(false);

  useEffect(() => {
    if (projects.length === 0) {
      setProjectId(0);
      return;
    }
    if (!projects.some((project) => project.id === projectId)) {
      const preferred =
        defaultProjectId && projects.some((project) => project.id === defaultProjectId)
          ? defaultProjectId
          : projects[0].id;
      setProjectId(preferred);
    }
  }, [projects, defaultProjectId, projectId]);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const value = text.trim();
    if (value === '' || projectId === 0 || submitting || busyRef.current) return;

    busyRef.current = true;
    void (async () => {
      try {
        const ok = await onAdd({
          text: value,
          projectId,
          priority,
          dueDate: dueDate || null,
        });
        if (ok !== false) {
          setText('');
          setDueDate('');
        }
      } catch {
        /* 错误由父组件展示 */
      } finally {
        busyRef.current = false;
      }
    })();
  }

  const noProjects = projects.length === 0;

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <input
        className="task-input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={noProjects ? '请先创建项目' : '添加学习任务，例如：复习第三章'}
        maxLength={80}
        aria-label="任务内容"
        disabled={submitting || noProjects}
      />
      <select
        value={projectId === 0 ? '' : projectId}
        onChange={(event) => setProjectId(Number(event.target.value))}
        aria-label="所属项目"
        disabled={submitting || noProjects}
      >
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
      <select
        value={priority}
        onChange={(event) => setPriority(event.target.value as TaskPriority)}
        aria-label="任务优先级"
        disabled={submitting || noProjects}
      >
        <option value="high">高优先级</option>
        <option value="medium">中优先级</option>
        <option value="low">低优先级</option>
      </select>
      <input
        type="date"
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
        aria-label="截止日期"
        disabled={submitting || noProjects}
      />
      <button type="submit" disabled={submitting || noProjects}>
        {submitting ? '添加中…' : '添加任务'}
      </button>
    </form>
  );
}
