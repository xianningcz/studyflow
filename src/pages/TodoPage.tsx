import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';
import { useProjects } from '../hooks/useProjects';
import { useTodos } from '../hooks/useTodos';
import { filterTasks } from '../lib/tasks';
import type { TaskPriority, TodoFilter, TodoInput, Todo } from '../types';

function parseFilter(value: string | null): TodoFilter {
  return value === 'active' || value === 'completed' ? value : 'all';
}

export default function TodoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = parseFilter(searchParams.get('filter'));
  const rawProjectId = searchParams.get('projectId');
  const projectFilter = rawProjectId ? Number(rawProjectId) : undefined;
  const validProjectFilter =
    projectFilter !== undefined && Number.isInteger(projectFilter) ? projectFilter : undefined;

  const {
    projects: activeProjects,
    loading: projectsLoading,
    error: projectsError,
    reload: reloadProjects,
  } = useProjects({ status: 'active' });

  const {
    todos,
    loading,
    error,
    mutationError,
    submitting,
    updatingIds,
    deletingIds,
    reload,
    addTodo,
    toggleTodo,
    removeTodo,
    clearMutationError,
  } = useTodos({
    filter,
    projectId: validProjectFilter,
    includeArchived: false,
  });

  const [keyword, setKeyword] = useState('');
  const [priority, setPriority] = useState<TaskPriority | 'all'>('all');
  const busyIds = useMemo(
    () => new Set([...updatingIds, ...deletingIds]),
    [updatingIds, deletingIds],
  );

  const visibleTodos = useMemo(
    () => filterTasks(todos, { filter, keyword, priority }),
    [todos, filter, keyword, priority],
  );

  const projectSelectValue = validProjectFilter ? String(validProjectFilter) : '';

  async function handleAdd(input: TodoInput): Promise<boolean> {
    return addTodo(input);
  }

  async function handleToggle(todo: Todo): Promise<boolean> {
    return toggleTodo(todo);
  }

  async function handleRemove(id: number): Promise<boolean> {
    return removeTodo(id);
  }

  function changeFilter(next: TodoFilter): void {
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'all') nextParams.delete('filter');
    else nextParams.set('filter', next);
    setSearchParams(nextParams);
  }

  function changeProject(value: string): void {
    const nextParams = new URLSearchParams(searchParams);
    if (value === '') nextParams.delete('projectId');
    else nextParams.set('projectId', value);
    setSearchParams(nextParams);
  }

  return (
    <section className="page todo-page">
      <header className="app-header">
        <div>
          <h1 className="page-title">任务</h1>
          <p className="subtitle">按项目管理学习任务，支持优先级、截止日期与筛选</p>
        </div>
      </header>

      {projectsError && (
        <div className="state-error" role="alert">
          <span>项目列表加载失败：{projectsError}</span>
          <button type="button" className="retry-btn" onClick={reloadProjects}>
            重试项目
          </button>
        </div>
      )}

      {!projectsLoading && activeProjects.length === 0 ? (
        <p className="hint">
          还没有进行中的项目，请先到 <Link to="/projects">项目页</Link> 创建一个项目。
        </p>
      ) : null}

      <TodoForm
        projects={activeProjects}
        defaultProjectId={validProjectFilter}
        onAdd={handleAdd}
        submitting={submitting}
      />

      {mutationError && (
        <div className="state-error mutation-error" role="alert">
          <span>操作失败：{mutationError}</span>
          <button type="button" className="retry-btn" onClick={clearMutationError}>
            知道了
          </button>
        </div>
      )}

      <div className="filter-bar">
        <div className="filter-tabs" role="group" aria-label="任务状态筛选">
          {(
            [
              ['all', '全部'],
              ['active', '未完成'],
              ['completed', '已完成'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`filter-tab${filter === value ? ' active' : ''}`}
              aria-pressed={filter === value}
              onClick={() => changeFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          className="filter-select"
          value={projectSelectValue}
          onChange={(event) => changeProject(event.target.value)}
          aria-label="按项目筛选"
        >
          <option value="">全部项目</option>
          {activeProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={priority}
          onChange={(event) => setPriority(event.target.value as TaskPriority | 'all')}
          aria-label="按优先级筛选"
        >
          <option value="all">全部优先级</option>
          <option value="high">高优先级</option>
          <option value="medium">中优先级</option>
          <option value="low">低优先级</option>
        </select>
        <input
          className="search-input"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="按任务内容搜索"
          aria-label="按任务内容搜索"
        />
        <span className="hint">
          {visibleTodos.length} / {todos.length}
        </span>
      </div>

      {loading ? (
        <p className="state-loading">正在加载任务…</p>
      ) : error ? (
        <div className="state-error" role="alert">
          <span>任务加载失败：{error}</span>
          <button type="button" className="retry-btn" onClick={reload}>
            重试
          </button>
        </div>
      ) : (
        <TodoList
          todos={visibleTodos}
          projects={activeProjects}
          busyIds={busyIds}
          onToggle={handleToggle}
          onRemove={handleRemove}
        />
      )}

      <footer className="app-footer">
        <span>共 {todos.length} 条任务</span>
        <span className="hint">数据来自 /api/todos · 刷新后仍在</span>
      </footer>
    </section>
  );
}
