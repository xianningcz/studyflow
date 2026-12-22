import StatsPanel from '../components/StatsPanel';
import { useStats } from '../hooks/useStats';
import { completionRate } from '../lib/tasks';

export default function StatsPage() {
  const { stats, loading, error, reload } = useStats();

  return (
    <section className="page stats-page">
      <header className="app-header">
        <div>
          <h1 className="page-title">统计</h1>
          <p className="subtitle">按项目查看任务总数、完成数与完成率</p>
        </div>
      </header>

      <StatsPanel stats={stats} loading={loading} error={error} onRetry={reload} />

      {stats && (
        <section className="panel">
          <h2 className="section-title">项目进度</h2>
          {stats.byProject.length === 0 ? (
            <p className="empty">还没有项目。</p>
          ) : (
            <div className="project-progress-list">
              {stats.byProject.map((project) => {
                const rate = completionRate(project.completed, project.total);
                return (
                  <div key={project.id} className="project-progress-row static">
                    <div className="project-progress-head">
                      <strong>
                        {project.name}
                        {project.archived ? <span className="archived-tag">已归档</span> : null}
                      </strong>
                      <span>
                        {project.completed}/{project.total} · {rate}%
                      </span>
                    </div>
                    <div className="progress">
                      <div className="progress-bar" style={{ width: `${rate}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </section>
  );
}
