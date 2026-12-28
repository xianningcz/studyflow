# StudyFlow · 学习任务管理平台

Web 编程期末大作业（题目Ⅰ：完整型 Web 应用）。

**GitHub 仓库：** https://github.com/xianningcz/studyflow

**在线地址：** https://studyflow-production-b615f30d.up.railway.app/（Railway，业务代码部署基线 `main` / `7d14903`；有限试用，限制见“部署配置”）

- 蔡哲铖（2023150214）：任务管理模块；统一请求层（API 封装、四类错误、取消/超时）。
- 梁智成（2023150010）：项目与归档模块；路由与页面组织、测试脚本、Railway 部署与公网验收。

## 项目定位

面向需要同时管理课程、考试、实习等多个学习事项的学生。用一个平台把“项目 → 任务 → 完成进度 → 归档”连成完整流程：

1. 创建项目，在项目下添加任务。
2. 完成任务、筛选/搜索任务，在统计页查看项目和整体完成率。
3. 归档项目，归档项目从进行中列表隐藏，可随时恢复。

## 页面与路由

| 路由        | 页面           | 主要功能                                             |
| ----------- | -------------- | ---------------------------------------------------- |
| `/`         | 首页 Dashboard | 总体统计、进行中项目进度、快速入口                   |
| `/todos`    | 任务           | 添加任务、项目/状态/优先级/关键字筛选、完成/删除任务 |
| `/projects` | 项目           | 创建、编辑、归档、删除项目，查看每个项目的进度       |
| `/archive`  | 归档           | 查看已归档项目，恢复或删除                           |
| `/stats`    | 统计           | 总体统计与各项目任务数、完成数、完成率               |
| `*`         | 404            | 未匹配路径兜底                                       |

## 技术栈

- React 18 + TypeScript 5 + Vite 6
- React Router 6
- Context API（主题）
- Vitest（单元测试）
- ESLint 9 + Prettier 3
- Node.js 原生 HTTP Mock API（`mock-api.mjs`、`server.mjs`）

选择理由：项目从 V4.0 继承 React + TypeScript + Vite 与 React Router；类型检查能在构建前发现字段和状态错误，Vite 提供快速的开发与构建体验，原生 Node HTTP 服务无额外运行时依赖，便于教学演示和部署验证。

## 运行方式

开发环境（两个终端）：

```powershell
cd "D:\2026\web\huge work\studyflow"
npm run mock   # 终端 1，Mock API http://127.0.0.1:3000
npm run dev    # 终端 2，Vite http://127.0.0.1:5180
```

生产构建与单进程服务（静态文件 + API + SPA History Fallback）：

```powershell
npm run build
npm start      # http://127.0.0.1:4173，默认监听 0.0.0.0
```

质量检查：

```powershell
npm run lint
npm run typecheck
npm run test
npm run format:check
npm run build
```

## API 清单

| 方法   | 路径                                                                   | 说明                                                               |
| ------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| GET    | `/api/projects?status=active\|archived\|all`                           | 项目列表，含任务数与完成数                                         |
| POST   | `/api/projects`                                                        | 创建项目，body `{ name, description }`                             |
| PUT    | `/api/projects/:id`                                                    | 更新项目，body `{ name, description, archived }`                   |
| DELETE | `/api/projects/:id`                                                    | 删除项目（同时删除其任务）                                         |
| GET    | `/api/todos?filter=all\|active\|completed&projectId=&includeArchived=` | 任务列表，默认排除归档项目任务                                     |
| POST   | `/api/todos`                                                           | 创建任务，body `{ text, projectId, priority, dueDate }`            |
| PUT    | `/api/todos/:id`                                                       | 更新任务，body `{ text, projectId, priority, dueDate, completed }` |
| DELETE | `/api/todos/:id`                                                       | 删除任务，204 不解析 JSON                                          |
| GET    | `/api/stats`                                                           | 总体与项目统计                                                     |

`priority` 为 `low | medium | high`；`dueDate` 为 `YYYY-MM-DD` 或 `null`。错误响应为 `{ ok: false, error: string }`。

本地 Mock API 另外提供测试控制接口（不属于业务接口）：`POST /api/__control`、`GET /api/__state`、`POST /api/__reset`，用于自动化验证 HTTP 500、加载延迟和超时。

## 数据与请求层

- `src/api/client.ts`：统一基址、JSON 请求、`response.ok` 检查、错误分为网络 / HTTP / 业务 / 解析四类；`AbortError` 原样抛出；204 不解析 JSON。
- `src/api/projects.ts`、`src/api/todos.ts`：项目、任务、统计的类型化 API 与运行时字段校验。
- `src/hooks/useProjects.ts`、`useTodos.ts`、`useStats.ts`：独立管理 loading/error/data；`AbortController` 清理；10 秒超时；`disposed`/`aborted` 防过期响应；POST/PUT/DELETE 分别防重复。
- 页面状态与 API 状态分离；主题放在 `ThemeContext`，列表的筛选条件写入 URL query，便于刷新和分享。
- Mock 数据保存在 Node 进程内存中：刷新页面仍保留，重启 `server.mjs` 后恢复初始数据；这是演示用 Mock API，不是持久数据库。

## 测试与证据

- 单元测试：`npm run test`，`src/lib/tasks.test.ts`（筛选、完成率、日期/优先级标签）和 `src/api/api.test.ts`（运行时校验、HTTP/业务/解析/网络/Abort 错误、查询参数、POST body、DELETE 204）。
- 端到端：`tools/final-verify.mjs` 通过 CDP 驱动真实浏览器，验证创建项目、添加/完成/删除任务、筛选、归档/恢复、统计、空输入、HTTP 500、统计失败不拖垮项目区、请求超时和 404。
- 当前结果：2 个测试文件，19/19 passed；`npm run lint`、`npm run typecheck`、`npm run format:check`、`npm run build` 均通过；本地 E2E 生成 11 张截图并写入 `verify-final.json`。
- 公网验收：2026-12-26 对 Railway URL 重新执行 HTTP 检查和真实浏览器 E2E，退出码 0，生成 `verify-online.json` 与 11 张线上截图。验收后演示数据已重置为初始值。
- Lighthouse 本机实验室：Performance 100、Accessibility 94、Best Practices 96、SEO 90；LCP 0.8s、CLS 0.057、TBT 20ms（`logs/lighthouse.report.json`）。
- 响应式：390px 视口下首页和任务页无横向溢出（`screenshots/12-mobile-dashboard.png`、`13-mobile-tasks.png`）。
- 截图：`screenshots/01-dashboard.png` 至 `13-mobile-tasks.png`；`screenshots/crops/` 是答辩 PPT 使用的裁剪图。
- 规范与构建：`logs/lint.txt`、`logs/typecheck.txt`、`logs/test.txt`、`logs/build.txt`、`logs/format.txt`、`logs/verify-final.txt`。
- 演示视频：`tools/demo-record.mjs` 通过 CDP 录制真实浏览器操作，再由 ffmpeg 生成提交目录的 `StudyFlow-系统演示.mp4`（约 26 秒，1280×720）。

## 部署配置

- 开发：Vite `/api` proxy 指向 `http://127.0.0.1:3000`。
- 生产：`npm run build` 后运行 `server.mjs`，同源提供 `dist` 与 `/api`；无扩展名路径回退 `index.html`，带扩展名的缺失资源返回 404。
- `VITE_API_URL` 在构建时注入，默认 `/api`；前后端分域时需设置为完整 API 地址或配置反向代理，并重新构建。`VITE_` 变量会进入客户端产物，不能放密钥。
- 在线部署：Railway Node Web Service，URL https://studyflow-production-b615f30d.up.railway.app/，业务代码部署基线为 `main` / `7d14903`。2026-12-26 公网验收确认 `/`、`/stats`、`/projects`、`/api/stats` 返回 200，`/assets/nope.js` 返回 404，真实浏览器 E2E 通过并生成 `verify-online.json` 与 11 张线上截图。仓库后续可能有只改文档的提交，若 Railway 自动部署不可用，需要手动重新部署。
- 部署限制：Railway 账号为有限试用（剩余 30 天或 5 美元，答辩前需保持活跃）；Mock 数据在实例内存中，重启/重新部署会重置；`/api/__control`、`/api/__state`、`/api/__reset` 当前公网仍可访问，且 CORS 为 `*`，仅适合课程演示，正式对外前应关闭或限制；Railway 控制台的自动部署状态可能不可用，后续更新可能需要手动重新部署。本机 `npm start`（4173）保留为兜底演示。
- GitHub 仓库：https://github.com/xianningcz/studyflow（public，`main` 分支）；提交记录：`e204ffd`（蔡哲铖：任务与请求层）、`51e538e`（梁智成：项目/归档/路由/测试）、`4f0bdea`（联合：验证、文档与布局稳定性）、`5842d4a`（联合：临时文件忽略、演示与验证证据）、`7d14903`（仓库地址与部署基线）、`790857f`（在线部署说明）。
- 项目文档、个人报告、答辩 PPT 和演示视频位于提交目录 `D:\2026\web\huge work`。

## 目录结构

```text
src/
  api/          请求封装、项目/任务 API、单测
  components/   ThemeToggle、ProjectForm、ProjectCard、TodoForm、TodoItem、TodoList、StatsPanel
  context/      ThemeContext
  hooks/        useProjects、useTodos、useStats
  lib/          filterTasks、completionRate、日期/优先级标签
  pages/        Dashboard、Projects、Todo、Archive、Stats、NotFound
  App.tsx       路由与导航
  main.tsx      入口
mock-api.mjs    本地 Mock API 数据与路由
mock-server.mjs 开发用 Mock API 进程
server.mjs      生产静态文件 + API + SPA 回退
tools/          自动化验证脚本（final-verify.mjs、demo-record.mjs）
```
