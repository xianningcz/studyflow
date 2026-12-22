import type { TodoStats } from '../types';

interface StatsPanelProps {
  stats: TodoStats | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export default function StatsPanel({ stats, loading, error, onRetry }: StatsPanelProps) {
  return (
    <section className="stats-panel" aria-label="任务统计">
      {loading ? (
        <p className="state-loading">统计加载中…</p>
      ) : error ? (
        <div className="state-error" role="alert">
          <span>统计加载失败：{error}</span>
          <button type="button" className="retry-btn" onClick={onRetry}>
            重试统计
          </button>
        </div>
      ) : stats ? (
        <div className="stats-grid">
          <div className="stat-card">
            <strong className="stat-value">{stats.total}</strong>
            <span className="stat-label">全部任务</span>
          </div>
          <div className="stat-card">
            <strong className="stat-value">{stats.active}</strong>
            <span className="stat-label">未完成</span>
          </div>
          <div className="stat-card">
            <strong className="stat-value">{stats.completed}</strong>
            <span className="stat-label">已完成</span>
          </div>
          <div className="stat-card">
            <strong className="stat-value">{stats.activeProjects}</strong>
            <span className="stat-label">进行中项目</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}
