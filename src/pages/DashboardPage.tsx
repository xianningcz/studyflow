import { Link } from 'react-router-dom';
import StatsPanel from '../components/StatsPanel';
import { useProjects } from '../hooks/useProjects';
import { useStats } from '../hooks/useStats';
import { completionRate } from '../lib/tasks';

export default function DashboardPage() {
  const { stats, loading: statsLoading, error: statsError, reload: reloadStats } = useStats();
  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
    reload: reloadProjects,
  } = useProjects({ status: 'active' });

  const topProjects = projects.slice(0, 4);

  return (
    <section className="page dashboard-page">
      <header className="app-header">
        <div>
          <h1 className="page-title">StudyFlow · 学习任务管理平台</h1>
          <p className="subtitle">把课程项目、学习任务和进度放在一个地方</p>
        </div>
      </header>

      <StatsPanel stats={stats} loading={statsLoading} error={statsError} onRetry={reloadStats} />

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <h2 className="section-title">进行中的项目</h2>
            <Link className="text-link" to="/projects">
              管理项目 →
            </Link>
          </div>

          {projectsLoading ? (
            <p className="state-loading">项目加载中…</p>
          ) : projectsError ? (
            <div className="state-error" role="alert">
              <span>项目加载失败：{projectsError}</span>
              <button type="button" className="retry-btn" onClick={reloadProjects}>
                重试
              </button>
            </div>
          ) : topProjects.length === 0 ? (
            <p className="empty">还没有进行中的项目，先去创建一个吧。</p>
          ) : (
            <div className="project-progress-list">
              {topProjects.map((project) => {
                const rate = completionRate(project.completedCount, project.taskCount);
                return (
                  <Link
                    key={project.id}
                    className="project-progress-row"
                    to={`/todos?projectId=${project.id}`}
                  >
                    <div className="project-progress-head">
                      <strong>{project.name}</strong>
                      <span>
                        {project.completedCount}/{project.taskCount} · {rate}%
                      </span>
                    </div>
                    <div className="progress">
                      <div className="progress-bar" style={{ width: `${rate}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel">
          <h2 className="section-title">快速入口</h2>
          <div className="quick-links">
            <Link className="quick-link" to="/todos">
              <strong>任务</strong>
              <span>添加、完成和筛选学习任务</span>
            </Link>
            <Link className="quick-link" to="/projects">
              <strong>项目</strong>
              <span>管理课程、考试或实习准备</span>
            </Link>
            <Link className="quick-link" to="/stats">
              <strong>统计</strong>
              <span>查看整体与各项目的完成率</span>
            </Link>
            <Link className="quick-link" to="/archive">
              <strong>归档</strong>
              <span>查看并恢复已归档项目</span>
            </Link>
          </div>
        </section>
      </div>
    </section>
  );
}
