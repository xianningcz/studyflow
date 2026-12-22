const INITIAL_PROJECTS = [
  { id: 1, name: 'Web 编程', description: '课程实验与期末大作业', archived: false },
  { id: 2, name: '英语四级', description: '词汇、听力与写作', archived: false },
  { id: 3, name: '实习准备', description: '简历与面试安排', archived: true },
];

const INITIAL_TODOS = [
  {
    id: 1,
    projectId: 1,
    text: '完成期末项目文档',
    completed: false,
    priority: 'high',
    dueDate: '2026-12-25',
  },
  {
    id: 2,
    projectId: 1,
    text: '检查测试与部署配置',
    completed: true,
    priority: 'medium',
    dueDate: '2026-12-26',
  },
  {
    id: 3,
    projectId: 2,
    text: '背 50 个四级单词',
    completed: false,
    priority: 'medium',
    dueDate: '2026-12-23',
  },
  {
    id: 4,
    projectId: 2,
    text: '做一套听力真题',
    completed: true,
    priority: 'low',
    dueDate: '2026-12-21',
  },
  {
    id: 5,
    projectId: 3,
    text: '整理简历项目经历',
    completed: false,
    priority: 'high',
    dueDate: null,
  },
];

let projects = INITIAL_PROJECTS.map((project) => ({ ...project }));
let todos = INITIAL_TODOS.map((todo) => ({ ...todo }));
let nextProjectId = 4;
let nextTodoId = 6;
let control = {
  delayMs: 0,
  failTodosStatus: 0,
  failStatsStatus: 0,
  failProjectsStatus: 0,
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Mock-Control',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class BadRequest extends Error {}

function bad(message) {
  throw new BadRequest(message);
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...CORS_HEADERS,
  });
  res.end(JSON.stringify(body));
}

function sendEmpty(res, status) {
  res.writeHead(status, { 'Cache-Control': 'no-store', ...CORS_HEADERS });
  res.end();
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new BadRequest('请求体过大'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new BadRequest('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function resetStore() {
  projects = INITIAL_PROJECTS.map((project) => ({ ...project }));
  todos = INITIAL_TODOS.map((todo) => ({ ...todo }));
  nextProjectId = 4;
  nextTodoId = 6;
  control = {
    delayMs: 0,
    failTodosStatus: 0,
    failStatsStatus: 0,
    failProjectsStatus: 0,
  };
}

function projectWithCounts(project) {
  const list = todos.filter((todo) => todo.projectId === project.id);
  return {
    ...project,
    taskCount: list.length,
    completedCount: list.filter((todo) => todo.completed).length,
  };
}

function statsPayload() {
  const byProject = projects.map((project) => {
    const list = todos.filter((todo) => todo.projectId === project.id);
    const completed = list.filter((todo) => todo.completed).length;
    return {
      id: project.id,
      name: project.name,
      archived: project.archived,
      total: list.length,
      completed,
      active: list.length - completed,
    };
  });
  const completed = todos.filter((todo) => todo.completed).length;
  return {
    total: todos.length,
    completed,
    active: todos.length - completed,
    activeProjects: projects.filter((project) => !project.archived).length,
    archivedProjects: projects.filter((project) => project.archived).length,
    byProject,
  };
}

function readProjectBody(body, requireArchived) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (name === '') bad('项目名称不能为空');
  if (requireArchived && typeof body.archived !== 'boolean') bad('archived 必须为布尔值');
  const archived = requireArchived ? body.archived : false;
  return { name, description, archived };
}

function normalizeDueDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    bad('dueDate 必须是 YYYY-MM-DD 或 null');
  }
  return value;
}

function readTodoBody(body, requireCompleted) {
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (text === '') bad('任务内容不能为空');
  const projectId = Number(body.projectId);
  if (!Number.isInteger(projectId) || projectId <= 0) bad('projectId 无效');
  const project = projects.find((item) => item.id === projectId);
  if (!project) bad('所属项目不存在');
  if (project.archived) bad('所属项目已归档');
  if (!['low', 'medium', 'high'].includes(body.priority)) bad('priority 无效');
  const dueDate = normalizeDueDate(body.dueDate);
  if (requireCompleted && typeof body.completed !== 'boolean') bad('completed 必须为布尔值');
  return {
    text,
    projectId,
    priority: body.priority,
    dueDate,
    completed: requireCompleted ? body.completed : false,
  };
}

function failureFor(pathname) {
  if (
    (pathname === '/api/projects' || /^\/api\/projects\/\d+$/.test(pathname)) &&
    control.failProjectsStatus > 0
  ) {
    return {
      status: control.failProjectsStatus,
      message: `Mock: /api/projects 故障（HTTP ${control.failProjectsStatus}）`,
    };
  }
  if (
    (pathname === '/api/todos' || /^\/api\/todos\/\d+$/.test(pathname)) &&
    control.failTodosStatus > 0
  ) {
    return {
      status: control.failTodosStatus,
      message: `Mock: /api/todos 故障（HTTP ${control.failTodosStatus}）`,
    };
  }
  if (pathname === '/api/stats' && control.failStatsStatus > 0) {
    return {
      status: control.failStatsStatus,
      message: `Mock: /api/stats 故障（HTTP ${control.failStatsStatus}）`,
    };
  }
  return null;
}

export async function handleApi(req, res) {
  if (!req.url) {
    sendJson(res, 400, { ok: false, error: '缺少 URL' });
    return;
  }

  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;
  const method = req.method ?? 'GET';

  if (method === 'OPTIONS') {
    sendEmpty(res, 204);
    return;
  }

  try {
    if (pathname === '/api/__control' && method === 'POST') {
      const body = await readJson(req);
      if (typeof body.delayMs === 'number') control.delayMs = Math.max(0, body.delayMs);
      if (typeof body.failTodosStatus === 'number') {
        control.failTodosStatus = body.failTodosStatus;
      }
      if (typeof body.failStatsStatus === 'number') {
        control.failStatsStatus = body.failStatsStatus;
      }
      if (typeof body.failProjectsStatus === 'number') {
        control.failProjectsStatus = body.failProjectsStatus;
      }
      sendJson(res, 200, { control, stats: statsPayload() });
      return;
    }

    if (pathname === '/api/__state' && method === 'GET') {
      sendJson(res, 200, { control, projects, todos, stats: statsPayload() });
      return;
    }

    if (pathname === '/api/__reset' && method === 'POST') {
      resetStore();
      sendJson(res, 200, { control, projects, todos, stats: statsPayload() });
      return;
    }

    if (control.delayMs > 0) await sleep(control.delayMs);

    const failure = failureFor(pathname);
    if (failure) {
      sendJson(res, failure.status, { ok: false, error: failure.message });
      return;
    }

    if (pathname === '/api/projects' && method === 'GET') {
      const status = url.searchParams.get('status') ?? 'all';
      const list =
        status === 'active'
          ? projects.filter((project) => !project.archived)
          : status === 'archived'
            ? projects.filter((project) => project.archived)
            : projects;
      sendJson(res, 200, list.map(projectWithCounts));
      return;
    }

    if (pathname === '/api/projects' && method === 'POST') {
      const body = await readJson(req);
      const input = readProjectBody(body, false);
      const project = { id: nextProjectId++, ...input };
      projects.unshift(project);
      sendJson(res, 201, projectWithCounts(project));
      return;
    }

    if (pathname === '/api/stats' && method === 'GET') {
      sendJson(res, 200, statsPayload());
      return;
    }

    const projectMatch = /^\/api\/projects\/(\d+)$/.exec(pathname);
    if (projectMatch) {
      const id = Number(projectMatch[1]);
      const index = projects.findIndex((project) => project.id === id);
      if (index < 0) {
        sendJson(res, 404, { ok: false, error: '项目不存在' });
        return;
      }

      if (method === 'PUT') {
        const body = await readJson(req);
        const input = readProjectBody(body, true);
        const updated = { ...projects[index], ...input };
        projects[index] = updated;
        sendJson(res, 200, projectWithCounts(updated));
        return;
      }

      if (method === 'DELETE') {
        projects.splice(index, 1);
        todos = todos.filter((todo) => todo.projectId !== id);
        sendEmpty(res, 204);
        return;
      }
    }

    if (pathname === '/api/todos' && method === 'GET') {
      const includeArchived = url.searchParams.get('includeArchived') === 'true';
      const archivedIds = new Set(
        projects.filter((project) => project.archived).map((project) => project.id),
      );
      let list = includeArchived ? todos : todos.filter((todo) => !archivedIds.has(todo.projectId));

      const projectIdParam = url.searchParams.get('projectId');
      if (projectIdParam !== null) {
        const projectId = Number(projectIdParam);
        if (!Number.isInteger(projectId)) {
          bad('projectId 无效');
        }
        list = list.filter((todo) => todo.projectId === projectId);
      }

      const filter = url.searchParams.get('filter') ?? 'all';
      if (filter === 'active') list = list.filter((todo) => !todo.completed);
      else if (filter === 'completed') list = list.filter((todo) => todo.completed);

      sendJson(res, 200, list);
      return;
    }

    if (pathname === '/api/todos' && method === 'POST') {
      const body = await readJson(req);
      const input = readTodoBody(body, false);
      const todo = { id: nextTodoId++, ...input };
      todos.push(todo);
      sendJson(res, 201, todo);
      return;
    }

    const todoMatch = /^\/api\/todos\/(\d+)$/.exec(pathname);
    if (todoMatch) {
      const id = Number(todoMatch[1]);
      const index = todos.findIndex((todo) => todo.id === id);
      if (index < 0) {
        sendJson(res, 404, { ok: false, error: '任务不存在' });
        return;
      }

      if (method === 'PUT') {
        const body = await readJson(req);
        const input = readTodoBody(body, true);
        const updated = { ...todos[index], ...input };
        todos[index] = updated;
        sendJson(res, 200, updated);
        return;
      }

      if (method === 'DELETE') {
        todos.splice(index, 1);
        sendEmpty(res, 204);
        return;
      }
    }

    sendJson(res, 404, { ok: false, error: `Mock API 未定义：${method} ${pathname}` });
  } catch (error) {
    if (error instanceof BadRequest) {
      sendJson(res, 400, { ok: false, error: error.message });
      return;
    }
    sendJson(res, 500, {
      ok: false,
      error: `Mock API 内部错误：${error instanceof Error ? error.message : String(error)}`,
    });
  }
}
