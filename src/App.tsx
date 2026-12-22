import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom';
import ThemeToggle from './components/ThemeToggle';
import DashboardPage from './pages/DashboardPage';
import TodoPage from './pages/TodoPage';
import ProjectsPage from './pages/ProjectsPage';
import ArchivePage from './pages/ArchivePage';
import StatsPage from './pages/StatsPage';
import NotFoundPage from './pages/NotFoundPage';

function SiteNav() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? 'nav-link active' : 'nav-link';

  return (
    <nav className="site-nav" aria-label="主导航">
      <Link className="brand" to="/">
        StudyFlow <small>学习任务管理</small>
      </Link>

      <div className="nav-links">
        <NavLink to="/" end className={linkClass}>
          首页
        </NavLink>
        <NavLink to="/todos" className={linkClass}>
          任务
        </NavLink>
        <NavLink to="/projects" className={linkClass}>
          项目
        </NavLink>
        <NavLink to="/archive" className={linkClass}>
          归档
        </NavLink>
        <NavLink to="/stats" className={linkClass}>
          统计
        </NavLink>
      </div>

      <ThemeToggle />
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <SiteNav />
        <main className="app-body">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/todos" element={<TodoPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
