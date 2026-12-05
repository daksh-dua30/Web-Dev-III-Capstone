import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trash2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { workspaceService } from '../services/workspaceService';
import { projectService } from '../services/projectService';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Badge, PROJECT_STATUS_META } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';

export function WorkspaceAdminPage() {
  const { user, refreshMe } = useAuth();
  const { workspaceId, workspace, members, isOwner, refreshWorkspace } = useWorkspace();
  const { showToast } = useToast();

  const [wsForm, setWsForm] = useState({ name: '', description: '' });
  const [savingWs, setSavingWs] = useState(false);
  const [regenLoading, setRegenLoading] = useState(false);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (workspace) {
      setWsForm({ name: workspace.name || '', description: workspace.description || '' });
    }
  }, [workspace]);

  const loadProjects = useCallback(async () => {
    if (!workspaceId || !isOwner) return;
    setLoadingProjects(true);
    try {
      const res = await projectService.list(workspaceId, { status: 'all' });
      setProjects(res.projects || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingProjects(false);
    }
  }, [workspaceId, isOwner, showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  if (!isOwner) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4" /> Workspace Owner access required
        </div>
        <p className="mt-1">
          Only Workspace Owners can modify workspace settings, member roles, or remove members.
        </p>
      </div>
    );
  }

  const handleSaveWorkspace = async (e) => {
    e.preventDefault();
    if (!wsForm.name.trim()) {
      showToast('Workspace name is required', 'error');
      return;
    }
    setSavingWs(true);
    try {
      await workspaceService.update(workspaceId, wsForm);
      await Promise.all([refreshWorkspace(), refreshMe()]);
      showToast('Workspace settings saved', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingWs(false);
    }
  };

  const handleRegenerateInvite = async () => {
    setRegenLoading(true);
    try {
      await workspaceService.regenerateInviteCode(workspaceId);
      await refreshWorkspace();
      showToast('Invite code regenerated', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRegenLoading(false);
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    try {
      await workspaceService.updateMemberRole(workspaceId, userId, nextRole);
      await refreshWorkspace();
      showToast('Member role updated', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveMember = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await workspaceService.removeMember(workspaceId, removeTarget.user._id);
      setRemoveTarget(null);
      await refreshWorkspace();
      showToast('Member removed from workspace', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRemoving(false);
    }
  };

  const handleToggleArchive = async (proj) => {
    const nextStatus = proj.status === 'archived' ? 'active' : 'archived';
    try {
      await projectService.update(proj._id, { status: nextStatus });
      showToast(
        nextStatus === 'archived' ? 'Project archived' : 'Project restored',
        'success'
      );
      loadProjects();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Workspace Admin</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Manage workspace configuration, member permissions, invite codes, and archived projects
        </p>
      </div>

      {/* General & Invite Code */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Workspace Details</h2>
          <form onSubmit={handleSaveWorkspace} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Workspace Name *
              </label>
              <input
                type="text"
                value={wsForm.name}
                onChange={(e) => setWsForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={wsForm.description}
                onChange={(e) => setWsForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingWs}>
                Save workspace
              </Button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">Invite Code</h2>
          <p className="mt-1 text-xs text-slate-500">
            Share this code with teammates so they can join this workspace from Workspace Setup.
          </p>
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-center font-mono text-base font-semibold text-slate-900">
            {workspace?.inviteCode}
          </div>
          <Button
            variant="secondary"
            className="mt-3 w-full"
            onClick={handleRegenerateInvite}
            loading={regenLoading}
          >
            <RefreshCw className="h-4 w-4" /> Regenerate invite code
          </Button>
        </section>
      </div>

      {/* Member Roles */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Member Access & Roles</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {members.map((m) => {
            const isSelf = m.user._id === user?._id;
            return (
              <div
                key={m._id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <Avatar user={m.user} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {m.user.name} {isSelf && <span className="text-xs text-slate-400">(You)</span>}
                    </p>
                    <p className="text-xs text-slate-500">{m.user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={m.role}
                    onChange={(e) => handleRoleChange(m.user._id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="owner">Workspace Owner</option>
                    <option value="manager">Project Manager</option>
                    <option value="member">Team Member</option>
                  </select>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(m)}
                      title="Remove from workspace"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Project Archive Controls */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Project Lifecycle</h2>
        </div>
        {loadingProjects ? (
          <LoadingState label="Loading projects..." />
        ) : (
          <div className="divide-y divide-slate-100">
            {projects.map((p) => (
              <div key={p._id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                    {p.key}
                  </span>
                  <span className="text-sm font-medium text-slate-900">{p.name}</span>
                  <Badge tone={PROJECT_STATUS_META[p.status]?.tone}>
                    {PROJECT_STATUS_META[p.status]?.label}
                  </Badge>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleToggleArchive(p)}
                >
                  {p.status === 'archived' ? 'Restore' : 'Archive'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemoveMember}
        loading={removing}
        title="Remove member from workspace?"
        description={`Remove ${removeTarget?.user?.name} from ${workspace?.name}? They will also be removed from all projects in this workspace.`}
        confirmLabel="Remove member"
      />
    </div>
  );
}
