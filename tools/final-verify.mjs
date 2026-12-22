// StudyFlow end-to-end verification + screenshots.
// Requires: server.mjs on 4173 and headless Edge CDP on 9222.
// Usage: node tools/final-verify.mjs <baseUrl> <outDir> <resultJson>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [base, outDir, resultFile] = process.argv.slice(2);
if (!base || !outDir || !resultFile) {
  console.error('usage: node tools/final-verify.mjs <baseUrl> <outDir> <resultJson>');
  process.exit(2);
}
const root = base.replace(/\/$/, '');
mkdirSync(outDir, { recursive: true });

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((target) => target.type === 'page');
if (!page) throw new Error('no page target found on CDP 9222');

const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (!msg.id || !pending.has(msg.id)) return;
  const { resolve, reject } = pending.get(msg.id);
  pending.delete(msg.id);
  if (msg.error) reject(new Error(JSON.stringify(msg.error)));
  else resolve(msg.result);
});
function send(method, params = {}) {
  const msgId = ++id;
  return new Promise((resolve, reject) => {
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1280,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});

async function ev(expression) {
  const res = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description ?? 'eval error');
  }
  return res.result.value;
}

async function poll(fn, label, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = await fn();
    if (value) return value;
    await sleep(150);
  }
  throw new Error(`timeout waiting for ${label}`);
}

async function shot(name) {
  await sleep(250);
  const png = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, name), Buffer.from(png.data, 'base64'));
  console.log('saved', name);
}

async function go(pathname, wait = 800) {
  await send('Page.navigate', { url: root + pathname });
  await sleep(wait);
}

async function control(body) {
  const response = await fetch(`${root}/api/__control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`control failed: ${response.status}`);
  return response.json();
}

async function reset() {
  await fetch(`${root}/api/__reset`, { method: 'POST' });
  await control({
    delayMs: 0,
    failTodosStatus: 0,
    failStatsStatus: 0,
    failProjectsStatus: 0,
  });
}

async function state() {
  return (await fetch(`${root}/api/__state`)).json();
}

async function fillInput(selector, value) {
  await ev(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('input not found: ' + ${JSON.stringify(selector)});
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
}

async function fillSelect(selector, value) {
  await ev(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('select not found: ' + ${JSON.stringify(selector)});
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
}

async function clickProjectButton(projectName, buttonText) {
  const found = await ev(`(() => {
    const card = [...document.querySelectorAll('.project-card')]
      .find((c) => c.querySelector('.project-name')?.textContent.trim() === ${JSON.stringify(projectName)});
    if (!card) return false;
    const btn = [...card.querySelectorAll('button')]
      .find((b) => b.textContent.trim().includes(${JSON.stringify(buttonText)}));
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!found) throw new Error(`project button not found: ${projectName} / ${buttonText}`);
  await sleep(500);
}

async function waitText(text) {
  await poll(
    () => ev(`document.body.innerText.includes(${JSON.stringify(text)})`),
    `text: ${text}`,
  );
}

const result = { capturedAt: new Date().toISOString(), base };

// 0) Initial dashboard
await reset();
await go('/');
await waitText('StudyFlow');
await waitText('进行中的项目');
await shot('01-dashboard.png');
result.dashboard = await ev(`(() => ({
  stats: [...document.querySelectorAll('.stat-value')].map((n) => n.textContent),
  projectNames: [...document.querySelectorAll('.project-progress-row strong')].map(
    (n) => n.textContent,
  ),
}))()`);

// 1) Create project
await go('/projects');
await fillInput('.project-form input[aria-label="项目名称"]', '考研英语');
await fillInput('.project-form input[aria-label="项目说明"]', '2027 考研英语复习');
await ev(`document.querySelector('.project-form').requestSubmit()`);
await waitText('考研英语');
await shot('02-projects.png');
const afterProject = await state();
const examProject = afterProject.projects.find((project) => project.name === '考研英语');
if (!examProject) throw new Error('project was not created');
result.projectCreated = {
  id: examProject.id,
  name: examProject.name,
  archived: examProject.archived,
};

// 2) Add two tasks to project
await go(`/todos?projectId=${examProject.id}`);
await poll(() => ev(`!!document.querySelector('.task-form')`), 'task form');
await poll(
  () =>
    ev(`document.querySelectorAll('.task-form select[aria-label="所属项目"] option').length > 0`),
  'project options',
);
await fillInput('.task-input', '背 30 个单词');
await fillSelect('select[aria-label="所属项目"]', String(examProject.id));
await fillSelect('select[aria-label="任务优先级"]', 'high');
await fillInput('input[aria-label="截止日期"]', '2026-12-30');
await ev(`document.querySelector('.task-form').requestSubmit()`);
await waitText('背 30 个单词');
await fillInput('.task-input', '完成阅读真题');
await ev(`document.querySelector('.task-form').requestSubmit()`);
await waitText('完成阅读真题');
await shot('03-tasks.png');

// 3) Toggle task complete
await ev(`(() => {
  const item = [...document.querySelectorAll('.todo-item')]
    .find((li) => li.querySelector('.todo-text')?.textContent.trim() === '背 30 个单词');
  if (!item) return false;
  const input = item.querySelector('input[type="checkbox"]');
  if (!input) return false;
  input.click();
  return true;
})()`);
await sleep(600);
const afterToggle = await state();
result.tasks = {
  projectTaskCount: afterToggle.todos.filter((todo) => todo.projectId === examProject.id).length,
  completedCount: afterToggle.todos.filter(
    (todo) => todo.projectId === examProject.id && todo.completed,
  ).length,
};
if (result.tasks.projectTaskCount !== 2 || result.tasks.completedCount !== 1) {
  throw new Error('task toggle/count did not match expectation');
}

// 4) Stats page shows project progress
await go('/stats');
await waitText('项目进度');
await waitText('考研英语');
await shot('04-stats.png');
result.stats = await ev(`(() => ({
  cards: [...document.querySelectorAll('.stat-card')].map((n) => n.textContent.replace(/\\s+/g, ' ').trim()),
  projectTexts: [...document.querySelectorAll('.project-progress-row')].map((n) => n.textContent.replace(/\\s+/g, ' ').trim())
}))()`);

// 5) Archive and restore flow
await go('/projects');
await clickProjectButton('考研英语', '归档');
await waitText('共 2 个进行中的项目');
await go('/archive');
await waitText('已归档');
await waitText('考研英语');
const archivedState = await state();
const archivedProject = archivedState.projects.find((project) => project.id === examProject.id);
if (!archivedProject?.archived) throw new Error('project was not archived');
await shot('05-archive.png');
await clickProjectButton('考研英语', '恢复');
await poll(
  () =>
    ev(
      `![...document.querySelectorAll('.project-name')].some((n) => n.textContent.trim() === '考研英语')`,
    ),
  'project removed from archive',
);
const restoredState = await state();
const restoredProject = restoredState.projects.find((project) => project.id === examProject.id);
if (restoredProject?.archived) throw new Error('project was not restored');
await go('/projects');
await waitText('考研英语');
await shot('06-projects-restored.png');
result.archiveRestore = {
  archived: archivedProject.archived,
  restored: restoredProject.archived,
};

// 6) Filter/search and blank input guard
await go(`/todos?projectId=${examProject.id}`);
await waitText('背 30 个单词');
await fillSelect('select[aria-label="按项目筛选"]', String(examProject.id));
await fillInput('.search-input', '单词');
await poll(
  () =>
    ev(
      `document.querySelectorAll('.todo-item').length === 1 && document.body.innerText.includes('背 30 个单词')`,
    ),
  'search filtered to one task',
);
const beforeBlank = (await state()).todos.length;
await fillInput('.task-input', '   ');
await ev(`document.querySelector('.task-form').requestSubmit()`);
await sleep(400);
const afterBlank = (await state()).todos.length;
if (beforeBlank !== afterBlank) throw new Error('blank task was created');
result.searchAndBlank = { beforeBlank, afterBlank, filtered: true };

// 7) Delete one task
await fillInput('.search-input', '单词');
await ev(`(() => {
  const item = [...document.querySelectorAll('.todo-item')]
    .find((li) => li.querySelector('.todo-text')?.textContent.trim() === '背 30 个单词');
  if (!item) return false;
  const btn = item.querySelector('.remove');
  if (!btn) return false;
  btn.click();
  return true;
})()`);
await sleep(500);
const afterDelete = (await state()).todos.length;
result.deleteTask = { afterBlank, afterDelete };
if (afterDelete >= afterBlank) throw new Error('task was not deleted');

// 8) Error states
await reset();
await control({ failProjectsStatus: 500 });
await go('/projects');
await poll(() => ev(`!!document.querySelector('.state-error')`), 'projects 500');
await shot('07-projects-500.png');
result.projectError = await ev(`document.querySelector('.state-error')?.innerText ?? ''`);

await control({ failProjectsStatus: 0, failTodosStatus: 500 });
await go('/todos');
await poll(() => ev(`!!document.querySelector('.state-error')`), 'todos 500');
await shot('08-todos-500.png');
result.todoError = await ev(`document.querySelector('.state-error')?.innerText ?? ''`);

await control({ failTodosStatus: 0, failStatsStatus: 500 });
await go('/');
await poll(() => ev(`!!document.querySelector('.stats-panel .state-error')`), 'stats 500');
await waitText('进行中的项目');
await shot('09-dashboard-stats-500.png');
result.statsError = await ev(
  `document.querySelector('.stats-panel .state-error')?.innerText ?? ''`,
);

// 9) 404
await reset();
await go('/not-a-page');
await waitText('这个页面不存在');
await shot('10-404.png');

// 10) request timeout (hook sets 10s timeout)
await reset();
await control({ delayMs: 12_000 });
await go('/projects', 500);
await poll(
  () => ev(`document.querySelector('.state-error')?.innerText.includes('请求超时') === true`),
  'request timeout',
  15_000,
);
await shot('11-timeout.png');
result.timeout = await ev(`document.querySelector('.state-error')?.innerText ?? ''`);

await reset();
await go('/');
await waitText('StudyFlow');
writeFileSync(resultFile, JSON.stringify(result, null, 2), 'utf-8');
console.log(JSON.stringify(result, null, 2));
ws.close();
