import { useRef, useState, type FormEvent } from 'react';
import type { ProjectInput } from '../types';

interface ProjectFormProps {
  onAdd: (input: ProjectInput) => void | Promise<boolean>;
  submitting?: boolean;
}

export default function ProjectForm({ onAdd, submitting = false }: ProjectFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const busyRef = useRef(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName === '' || submitting || busyRef.current) return;

    busyRef.current = true;
    void (async () => {
      try {
        const ok = await onAdd({ name: trimmedName, description: description.trim() });
        if (ok !== false) {
          setName('');
          setDescription('');
        }
      } catch {
        /* 错误由父组件展示 */
      } finally {
        busyRef.current = false;
      }
    })();
  }

  return (
    <form className="project-form" onSubmit={handleSubmit}>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="项目名称，例如：Web 编程"
        maxLength={60}
        aria-label="项目名称"
        disabled={submitting}
      />
      <input
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="一句话说明这个项目（可选）"
        maxLength={120}
        aria-label="项目说明"
        disabled={submitting}
      />
      <button type="submit" disabled={submitting}>
        {submitting ? '创建中…' : '创建项目'}
      </button>
    </form>
  );
}
