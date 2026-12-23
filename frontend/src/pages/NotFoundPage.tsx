import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="card flex flex-col items-center px-4 py-20 text-center">
      <p className="text-5xl font-semibold text-indigo-600">404</p>
      <h1 className="mt-3 text-xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-1 text-sm text-slate-500">The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-primary mt-6">
        Back to dashboard
      </Link>
    </div>
  );
}
