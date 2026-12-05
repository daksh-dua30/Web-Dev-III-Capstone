import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, KeyRound, ArrowLeft } from 'lucide-react';
import { workspaceService } from '../services/workspaceService';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { BrandMark } from '../components/layout/BrandMark';
import { Footer } from '../components/layout/Footer';

export function WorkspaceSetupPage() {
  const { workspaces, refreshMe } = useAuth();
  const { selectWorkspace } = useWorkspace();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [createForm, setCreateForm] = useState({ name: '', description: '' });
  const [inviteCode, setInviteCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (!createForm.name.trim()) {
      setError('Workspace name is required');
      return;
    }

    setCreating(true);
    try {
      const res = await workspaceService.create({
        name: createForm.name.trim(),
        description: createForm.description.trim(),
      });
      await refreshMe();
      selectWorkspace(res.workspace._id);
      showToast(`Created workspace "${res.workspace.name}"`, 'success');
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    if (!inviteCode.trim()) {
      setError('Invite code is required');
      return;
    }

    setJoining(true);
    try {
      const res = await workspaceService.join(inviteCode.trim());
      await refreshMe();
      selectWorkspace(res.workspace._id);
      showToast(`Joined workspace "${res.workspace.name}"`, 'success');
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" />
            <span className="text-base font-semibold text-slate-900">Cadence</span>
          </Link>
          {workspaces.length > 0 && (
            <Link
              to="/app/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" /> Back to workspace
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-slate-900">Workspace Setup</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create a new workspace as an Owner, or join an existing team using an invite code.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {/* Create Workspace */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">Create a workspace</h2>
            <p className="mt-1 text-sm text-slate-500">
              Start fresh with your own projects, team members, and invite link.
            </p>
            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Workspace name *
                </label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Acme Engineering"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={createForm.description}
                  onChange={(e) => setCreateForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="What does this team build or manage?"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <Button type="submit" loading={creating} className="w-full">
                Create workspace
              </Button>
            </form>
          </div>

          {/* Join Workspace */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <KeyRound className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">Join via invite code</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter the workspace invite code shared by your Workspace Owner.
            </p>
            <form onSubmit={handleJoin} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Invite code *
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CAD-NORTH1"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase focus:border-blue-500 focus:outline-none"
                />
              </div>
              <p className="text-xs text-slate-400">
                Sample workspace invite code: <code className="text-slate-600">CAD-NORTH1</code>
              </p>
              <Button type="submit" variant="secondary" loading={joining} className="w-full">
                Join workspace
              </Button>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
