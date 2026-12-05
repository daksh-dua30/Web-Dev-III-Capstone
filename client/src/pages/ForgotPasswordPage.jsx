import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../services/authService';
import { BrandMark } from '../components/layout/BrandMark';
import { Button } from '../components/ui/Button';
import { Footer } from '../components/layout/Footer';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      const data = await authService.forgotPassword({ email: email.trim() });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
            <h1 className="mt-4 text-2xl font-semibold text-slate-900">Reset your password</h1>
            <p className="mt-1 text-sm text-slate-500">
              Generate a temporary reset code to choose a new password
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
                  Account email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <Button type="submit" loading={loading} className="w-full">
                Generate reset code
              </Button>
            </form>

            {result && (
              <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                <p>{result.message}</p>
                {result.resetToken && (
                  <p className="mt-2 font-mono font-semibold">
                    Reset Code: {result.resetToken}
                  </p>
                )}
                <Link
                  to={`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(result.resetToken || '')}`}
                  className="mt-2 inline-block font-semibold text-blue-700 underline"
                >
                  Continue to reset password →
                </Link>
              </div>
            )}
          </div>

          <p className="text-center text-sm text-slate-600">
            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}
