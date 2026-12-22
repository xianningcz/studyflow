import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchProjects } from './projects';
import { createTodo, deleteTodo, fetchStats, fetchTodos } from './todos';

function mockJson(body: unknown, init: ResponseInit = {}) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      ...init,
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('todos API', () => {
  it('解析任务列表，并带上过滤条件查询', async () => {
    const fetchMock = mockJson([
      {
        id: 1,
        projectId: 2,
        text: '任务 A',
        completed: false,
        priority: 'high',
        dueDate: '2026-12-25',
      },
    ]);
    const result = await fetchTodos({ filter: 'active', projectId: 2 });
    expect(result).toEqual([
      {
        id: 1,
        projectId: 2,
        text: '任务 A',
        completed: false,
        priority: 'high',
        dueDate: '2026-12-25',
      },
    ]);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/todos?filter=active&projectId=2');
  });

  it('POST 创建任务时发送 JSON body', async () => {
    const fetchMock = mockJson(
      {
        id: 6,
        projectId: 1,
        text: '新任务',
        completed: false,
        priority: 'medium',
        dueDate: null,
      },
      { status: 201 },
    );
    await createTodo({ text: '新任务', projectId: 1, priority: 'medium', dueDate: null });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ text: '新任务', projectId: 1, priority: 'medium', dueDate: null }),
    });
  });

  it('HTTP 500 归类为 http 错误', async () => {
    mockJson({ ok: false, error: '服务器错误' }, { status: 500 });
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'http', status: 500 });
  });

  it('业务 ok:false 归类为 business 错误', async () => {
    mockJson({ ok: false, error: '维护中' });
    await expect(fetchStats()).rejects.toMatchObject({ kind: 'business' });
  });

  it('结构错误归类为 parse 错误', async () => {
    mockJson([{ id: 1, projectId: 1, text: '缺少 completed' }]);
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'parse' });
  });

  it('网络异常归类为 network 错误', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(fetchTodos()).rejects.toMatchObject({ kind: 'network' });
  });

  it('abort 原样抛出，不当作网络错误', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError')));
    await expect(fetchTodos()).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('DELETE 204 不解析 JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(deleteTodo(1)).resolves.toBeUndefined();
  });
});

describe('projects API', () => {
  it('解析项目列表并带状态条件', async () => {
    const fetchMock = mockJson([
      {
        id: 1,
        name: 'Web 编程',
        description: '课程',
        archived: false,
        taskCount: 2,
        completedCount: 1,
      },
    ]);
    const result = await fetchProjects({ status: 'archived' });
    expect(result[0]).toMatchObject({ name: 'Web 编程', taskCount: 2, completedCount: 1 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/projects?status=archived');
  });
});

describe('stats API', () => {
  it('解析总体和项目统计', async () => {
    mockJson({
      total: 5,
      completed: 2,
      active: 3,
      activeProjects: 2,
      archivedProjects: 1,
      byProject: [{ id: 1, name: 'Web 编程', archived: false, total: 2, completed: 1, active: 1 }],
    });
    const result = await fetchStats();
    expect(result.total).toBe(5);
    expect(result.byProject[0].name).toBe('Web 编程');
    expect(result.archivedProjects).toBe(1);
  });
});
