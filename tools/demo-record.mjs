// Record a real browser demo with CDP screencast.
// Requires server.mjs on 4173 and headless Edge CDP on 9222.
// Output: demo-frames/*.jpg + demo-frames/frames.json
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const base = 'http://127.0.0.1:4173';
const outDir = process.argv[2] ?? 'demo-frames';
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((target) => target.type === 'page');
if (!page) throw new Error('no page target');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const frames = [];
let frameNo = 0;
let recording = false;
let startTime = 0;

ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Page.screencastFrame') {
    const { data, sessionId, metadata } = msg.params;
    if (recording) {
      const file = `frame-${String(++frameNo).padStart(5, '0')}.jpg`;
      writeFileSync(join(outDir, file), Buffer.from(data, 'base64'));
      frames.push({
        file,
        ts: Date.now() - startTime,
        width: metadata.deviceWidth,
        height: metadata.deviceHeight,
      });
    }
    void send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  }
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
  height: 720,
  deviceScaleFactor: 1,
  mobile: false,
});

async function ev(expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? 'eval error');
  return result.result.value;
}

async function poll(fn, label, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await fn()) return;
    await sleep(150);
  }
  throw new Error('timeout: ' + label);
}

async function go(path, wait = 1500) {
  await send('Page.navigate', { url: base + path });
  await sleep(wait);
}

async function fillInput(selector, value) {
  await ev(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('input not found');
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
}

async function fillSelect(selector, value) {
  await ev(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('select not found');
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
}

async function clickText(selector, text) {
  const ok = await ev(`(() => {
    const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const node = nodes.find((n) => n.textContent.trim().includes(${JSON.stringify(text)}));
    if (!node) return false;
    node.click();
    return true;
  })()`);
  if (!ok) throw new Error(`not found: ${selector} / ${text}`);
  await sleep(900);
}

async function state() {
  return (await fetch(base + '/api/__state')).json();
}

// Reset data before recording.
await fetch(base + '/api/__reset', { method: 'POST' });
await go('/', 2500);
await poll(
  () =>
    ev(
      `document.body.innerText.includes('StudyFlow') && document.querySelectorAll('.stat-value').length === 4`,
    ),
  'dashboard',
);
await send('Page.startScreencast', {
  format: 'jpeg',
  quality: 82,
  maxWidth: 1280,
  maxHeight: 720,
  everyNthFrame: 1,
});
recording = true;
startTime = Date.now();
await sleep(1200);

await clickText('.nav-link', '项目');
await poll(() => ev(`!!document.querySelector('.project-form')`), 'projects page');
await fillInput('.project-form input[aria-label="项目名称"]', '期末复习');
await fillInput('.project-form input[aria-label="项目说明"]', '2027 春季学期 · 三门课程');
await sleep(500);
await ev(`document.querySelector('.project-form').requestSubmit()`);
await poll(() => ev(`document.body.innerText.includes('期末复习')`), 'project created');
await sleep(1400);

const st = await state();
const project = st.projects.find((p) => p.name === '期末复习');
if (!project) throw new Error('project missing');
await ev(`(() => {
  const card = [...document.querySelectorAll('.project-card')].find((c) => c.querySelector('.project-name')?.textContent.trim() === '期末复习');
  const link = card?.querySelector('a.text-link');
  if (!link) return false;
  link.click();
  return true;
})()`);
await poll(
  () =>
    ev(`document.body.innerText.includes('期末复习') && !!document.querySelector('.task-form')`),
  'tasks page',
);
await poll(
  () =>
    ev(`document.querySelectorAll('.task-form select[aria-label="所属项目"] option').length > 0`),
  'project options',
);
await sleep(1000);

await fillInput('.task-input', '复习第三章');
await fillSelect('select[aria-label="任务优先级"]', 'high');
await fillInput('input[aria-label="截止日期"]', '2026-12-30');
await sleep(400);
await ev(`document.querySelector('.task-form').requestSubmit()`);
await poll(() => ev(`document.body.innerText.includes('复习第三章')`), 'task 1');
await sleep(900);

await fillInput('.task-input', '完成课后习题');
await fillSelect('select[aria-label="任务优先级"]', 'medium');
await fillInput('input[aria-label="截止日期"]', '2026-12-28');
await sleep(400);
await ev(`document.querySelector('.task-form').requestSubmit()`);
await poll(() => ev(`document.body.innerText.includes('完成课后习题')`), 'task 2');
await sleep(1200);

await ev(`(() => {
  const item = [...document.querySelectorAll('.todo-item')].find((li) => li.querySelector('.todo-text')?.textContent.trim() === '复习第三章');
  const input = item?.querySelector('input[type="checkbox"]');
  if (!input) return false;
  input.click();
  return true;
})()`);
await sleep(1400);

await clickText('.nav-link', '统计');
await poll(() => ev(`document.body.innerText.includes('项目进度')`), 'stats');
await sleep(1800);

await clickText('.nav-link', '项目');
await poll(() => ev(`!!document.querySelector('.project-card')`), 'projects again');
await sleep(1000);
await ev(`(() => {
  const card = [...document.querySelectorAll('.project-card')].find((c) => c.querySelector('.project-name')?.textContent.trim() === '期末复习');
  const btn = [...(card?.querySelectorAll('button') ?? [])].find((b) => b.textContent.includes('归档'));
  if (!btn) return false;
  btn.click();
  return true;
})()`);
await sleep(1600);

await clickText('.nav-link', '归档');
await poll(() => ev(`document.body.innerText.includes('期末复习')`), 'archive');
await sleep(1600);
await ev(`(() => {
  const card = [...document.querySelectorAll('.project-card')].find((c) => c.querySelector('.project-name')?.textContent.trim() === '期末复习');
  const btn = [...(card?.querySelectorAll('button') ?? [])].find((b) => b.textContent.includes('恢复'));
  if (!btn) return false;
  btn.click();
  return true;
})()`);
await sleep(1800);

await clickText('.nav-link', '首页');
await poll(() => ev(`document.querySelectorAll('.stat-value').length === 4`), 'home');
await sleep(2500);

recording = false;
await send('Page.stopScreencast');
await sleep(400);
writeFileSync(
  join(outDir, 'frames.json'),
  JSON.stringify({ frames, capturedAt: new Date().toISOString() }, null, 2),
);
console.log('frames', frames.length, 'duration ms', frames.at(-1)?.ts ?? 0);
ws.close();
