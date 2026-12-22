import ProjectCard from '../components/ProjectCard';
import ProjectForm from '../components/ProjectForm';
import { useProjects } from '../hooks/useProjects';

export default function ProjectsPage() {
  const {
    projects,
    loading,
    error,
    mutationError,
    submitting,
    reload,
    createProject,
    updateProject,
    deleteProject,
    clearMutationError,
  } = useProjects({ status: 'active' });

  async function archiveProject(project: {
    id: number;
    name: string;
    description: string;
    archived: boolean;
  }): Promise<boolean> {
    return updateProject(project.id, {
      name: project.name,
      description: project.description,
      archived: true,
    });
  }

  return (
    <section className="page projects-page">
      <header className="app-header">
        <div>
          <h1 className="page-title">项目</h1>
          <p className="subtitle">每个项目是一组相关学习任务，归档后可在归档页恢复</p>
        </div>
      </header>

      <ProjectForm onAdd={createProject} submitting={submitting} />

      {mutationError && (
        <div className="state-error mutation-error" role="alert">
          <span>操作失败：{mutationError}</span>
          <button type="button" className="retry-btn" onClick={clearMutationError}>
            知道了
          </button>
        </div>
      )}

      {loading ? (
        <p className="state-loading">正在加载项目…</p>
      ) : error ? (
        <div className="state-error" role="alert">
          <span>项目加载失败：{error}</span>
          <button type="button" className="retry-btn" onClick={reload}>
            重试
          </button>
        </div>
      ) : projects.length === 0 ? (
        <p className="empty">还没有进行中的项目，先创建一个项目再添加任务。</p>
      ) : (
        <div className="project-grid">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              busy={submitting}
              onUpdate={updateProject}
              onArchive={archiveProject}
              onDelete={deleteProject}
            />
          ))}
        </div>
      )}

      <footer className="app-footer">
        <span>共 {projects.length} 个进行中的项目</span>
        <span className="hint">归档的项目不会出现在这里</span>
      </footer>
    </section>
  );
}
