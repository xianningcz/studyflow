import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { completionRate } from '../lib/tasks';
import type { Project, ProjectInput } from '../types';

interface ProjectCardProps {
  project: Project;
  busy?: boolean;
  onUpdate: (id: number, input: ProjectInput & { archived: boolean }) => Promise<boolean>;
  onArchive: (project: Project) => Promise<boolean>;
  onDelete: (id: number) => Promise<boolean>;
}

export default function ProjectCard({
  project,
  busy = false,
  onUpdate,
  onArchive,
  onDelete,
}: ProjectCardProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);

  useEffect(() => {
    setName(project.name);
    setDescription(project.description);
  }, [project.id, project.name, project.description]);

  const rate = completionRate(project.completedCount, project.taskCount);

  async function save(): Promise<void> {
    const trimmedName = name.trim();
    if (trimmedName === '') return;
    const ok = await onUpdate(project.id, {
      name: trimmedName,
      description: description.trim(),
      archived: project.archived,
    });
    if (ok) setEditing(false);
  }

  return (
    <article className="project-card">
      <div className="project-card-head">
        {editing ? (
          <div className="project-edit">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-label="编辑项目名称"
              maxLength={60}
            />
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-label="编辑项目说明"
              maxLength={120}
            />
          </div>
        ) : (
          <div>
            <h3 className="project-name">{project.name}</h3>
            <p className="project-desc">{project.description || '暂无项目说明'}</p>
          </div>
        )}
        <span className="project-badge">进行中</span>
      </div>

      <div className="progress" aria-label={`完成 ${rate}%`}>
        <div className="progress-bar" style={{ width: `${rate}%` }} />
      </div>
      <p className="project-meta">
        共 {project.taskCount} 条任务，已完成 {project.completedCount} 条 · {rate}%
      </p>

      <div className="project-actions">
        {editing ? (
          <>
            <button type="button" disabled={busy} onClick={() => void save()}>
              保存
            </button>
            <button type="button" disabled={busy} onClick={() => setEditing(false)}>
              取消
            </button>
          </>
        ) : (
          <>
            <Link className="text-link" to={`/todos?projectId=${project.id}`}>
              查看任务 →
            </Link>
            <button type="button" disabled={busy} onClick={() => setEditing(true)}>
              编辑
            </button>
            <button type="button" disabled={busy} onClick={() => void onArchive(project)}>
              归档
            </button>
            <button
              type="button"
              className="danger-link"
              disabled={busy}
              onClick={() => void onDelete(project.id)}
            >
              删除
            </button>
          </>
        )}
      </div>
    </article>
  );
}
