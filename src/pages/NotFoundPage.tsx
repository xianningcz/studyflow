import { Link, useLocation } from 'react-router-dom';

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <section className="page not-found-page">
      <p className="not-found-code">404</p>
      <h1 className="page-title">这个页面不存在</h1>
      <p className="page-lead">
        没有匹配到路径 <code>{location.pathname}</code>。可用页面是首页、任务、项目、归档和统计。
      </p>
      <p className="page-actions">
        <Link className="primary-link" to="/">
          返回首页
        </Link>
      </p>
    </section>
  );
}
