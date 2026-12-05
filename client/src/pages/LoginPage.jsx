import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandMark } from '../components/layout/BrandMark';
import { Button } from '../components/ui/Button';
import { Footer } from '../components/layout/Footer';

const SAMPLE_ACCOUNTS = [
  { label: 'Workspace Owner', email: 'daksh@northstar.io', role: 'Owner' },
  { label: 'Project Manager', email: 'maya@northstar.io', role: 'Manager' },
  { label: 'Team Member', email: 'arjun@northstar.io', role: 'Member' },
];

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required');
      return;
    }

    setLoading(true);
    try {
      const me = await login({ email: email.trim(), password });
      showToast('Signed in successfully', 'success');
      if (me?.user) {
        navigate('/app/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillSampleAccount = (sampleEmail) => {
    setEmail(sampleEmail);
    setPassword('Cadence@2026');
    setError('');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <span className="text-xl font-semibold tracking-tight text-slate-900">Cadence</span>
            </Link>
            <h1 className="mt-4 text-2xl font-semibold text-slate-900">Sign in to your account</h1>
            <p className="mt-1 text-sm text-slate-500">
              Access your workspaces, projects, and active tasks
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <Button type="submit" loading={loading} className="w-full">
                Sign in
              </Button>
            </form>

            {/* Quick-fill Sample Workspace Accounts */}
            <div className="mt-6 border-t border-slate-200 pt-4">
              <p className="text-xs font-medium text-slate-500">
                Sample workspace accounts (password: <code className="text-slate-700">Cadence@2026</code>)
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {SAMPLE_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillSampleAccount(acc.email)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
                  >
                    <p className="text-xs font-semibold text-slate-800">{acc.role}</p>
                    <p className="truncate text-[11px] text-slate-500">{acc.email.split('@')[0]}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="text-center text-sm text-slate-600">
            New to Cadence?{' '}
            <Link to="/register" className="font-medium text-blue-600 hover:text-blue-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}
