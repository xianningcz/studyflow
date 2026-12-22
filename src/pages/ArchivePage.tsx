import { Link } from 'react-router-dom';
import { useProjects } from '../hooks/useProjects';
import { completionRate } from '../lib/tasks';

export default function ArchivePage() {
  const {
    projects,
    loading,
    error,
    mutationError,
    submitting,
    reload,
    updateProject,
    deleteProject,
    clearMutationError,
  } = useProjects({ status: 'archived' });

  async function restore(project: {
    id: number;
    name: string;
    description: string;
    archived: boolean;
  }): Promise<boolean> {
    return updateProject(project.id, {
      name: project.name,
      description: project.description,
      archived: false,
    });
  }

  return (
    <section className="page archive-page">
      <header className="app-header">
        <div>
          <h1 className="page-title">归档</h1>
          <p className="subtitle">归档项目暂时从进行中列表隐藏，可随时恢复</p>
        </div>
      </header>

      {mutationError && (
        <div className="state-error mutation-error" role="alert">
          <span>操作失败：{mutationError}</span>
          <button type="button" className="retry-btn" onClick={clearMutationError}>
            知道了
          </button>
        </div>
      )}

      {loading ? (
        <p className="state-loading">正在加载归档项目…</p>
      ) : error ? (
        <div className="state-error" role="alert">
          <span>归档项目加载失败：{error}</span>
          <button type="button" className="retry-btn" onClick={reload}>
            重试
          </button>
        </div>
      ) : projects.length === 0 ? (
        <p className="empty">还没有归档项目。</p>
      ) : (
        <div className="project-grid">
          {projects.map((project) => {
            const rate = completionRate(project.completedCount, project.taskCount);
            return (
              <article key={project.id} className="project-card archived">
                <div className="project-card-head">
                  <div>
                    <h3 className="project-name">{project.name}</h3>
                    <p className="project-desc">{project.description || '暂无项目说明'}</p>
                  </div>
                  <span className="project-badge archived-badge">已归档</span>
                </div>
                <div className="progress">
                  <div className="progress-bar" style={{ width: `${rate}%` }} />
                </div>
                <p className="project-meta">
                  共 {project.taskCount} 条任务，已完成 {project.completedCount} 条 · {rate}%
                </p>
                <div className="project-actions">
                  <Link className="text-link" to={`/stats`}>
                    查看统计 →
                  </Link>
                  <button type="button" disabled={submitting} onClick={() => void restore(project)}>
                    恢复
                  </button>
                  <button
                    type="button"
                    className="danger-link"
                    disabled={submitting}
                    onClick={() => void deleteProject(project.id)}
                  >
                    删除
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <footer className="app-footer">
        <span>共 {projects.length} 个归档项目</span>
        <Link className="footer-link" to="/projects">
          去看进行中的项目 →
        </Link>
      </footer>
    </section>
  );
}
