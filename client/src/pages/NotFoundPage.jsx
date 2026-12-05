import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../components/layout/BrandMark';
import { Footer } from '../components/layout/Footer';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <BrandMark className="h-10 w-10" />
        <p className="mt-5 font-mono text-sm font-semibold text-blue-600">404</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">Page not found</h1>
        <p className="mt-2 max-w-md text-sm text-slate-500">
          The page or resource you requested does not exist or may have been moved.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            to="/app/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" /> Go to dashboard
          </Link>
          <Link
            to="/"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Home
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
