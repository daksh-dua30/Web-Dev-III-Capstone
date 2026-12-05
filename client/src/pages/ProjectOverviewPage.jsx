import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Kanban,
  Pencil,
  UserPlus,
  Trash2,
  Flag,
  Calendar,
  ArrowLeft,
  Plus,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { milestoneService, projectService } from '../services/projectService';
import { Button } from '../components/ui/Button';
import { Badge, PROJECT_STATUS_META } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { LoadingState } from '../components/ui/LoadingState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { ProjectFormModal } from '../components/tasks/ProjectFormModal';

export function ProjectOverviewPage() {
  const { projectId } = useParams();
  const { members: workspaceMembers, isManagerOrOwner } = useWorkspace();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [removeMemberTarget, setRemoveMemberTarget] = useState(null);
  const [removingMember, setRemovingMember] = useState(false);

  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [milestoneForm, setMilestoneForm] = useState({
    title: '',
    description: '',
    dueDate: '',
  });
  const [savingMilestone, setSavingMilestone] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectService.get(projectId);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  if (loading) return <LoadingState label="Loading project overview..." />;
  if (error) {
    return (
      <div className="space-y-3">
        <Link to="/app/projects" className="inline-flex items-center gap-1.5 text-sm text-blue-600">
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { project, members, taskStats, milestones } = data;
  const memberUserIds = new Set(members.map((m) => m.user._id));
  const availableToAdd = workspaceMembers.filter((wm) => !memberUserIds.has(wm.user._id));

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setAddingMember(true);
    try {
      await projectService.addMember(projectId, selectedUserId);
      setSelectedUserId('');
      showToast('Member added to project', 'success');
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!removeMemberTarget) return;
    setRemovingMember(true);
    try {
      await projectService.removeMember(projectId, removeMemberTarget.user._id);
      showToast('Member removed from project', 'success');
      setRemoveMemberTarget(null);
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRemovingMember(false);
    }
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    if (!milestoneForm.title.trim() || !milestoneForm.dueDate) {
      showToast('Title and due date are required', 'error');
      return;
    }
    setSavingMilestone(true);
    try {
      await milestoneService.create(projectId, {
        title: milestoneForm.title.trim(),
        description: milestoneForm.description.trim(),
        dueDate: milestoneForm.dueDate,
      });
      showToast('Milestone created', 'success');
      setMilestoneForm({ title: '', description: '', dueDate: '' });
      setMilestoneModalOpen(false);
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingMilestone(false);
    }
  };

  const handleToggleMilestone = async (ms) => {
    const nextStatus = ms.status === 'completed' ? 'in_progress' : 'completed';
    try {
      await milestoneService.update(ms._id, { status: nextStatus });
      showToast(`Milestone marked ${nextStatus.replace('_', ' ')}`, 'success');
      loadProject();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            to="/app/projects"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {project.key}
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {project.name}
            </h1>
            <Badge tone={PROJECT_STATUS_META[project.status]?.tone}>
              {PROJECT_STATUS_META[project.status]?.label}
            </Badge>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            {project.description || 'No description provided for this project.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isManagerOrOwner && (
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Edit project
            </Button>
          )}
          <Link
            to={`/app/projects/${project._id}/board`}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Kanban className="h-4 w-4" /> Open Kanban Board
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Completion</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{taskStats.progress}%</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${taskStats.progress}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Tasks</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{taskStats.total}</p>
          <p className="mt-1 text-xs text-slate-500">
            {taskStats.todo} To Do · {taskStats.in_progress} In Progress
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Project Lead</p>
          <div className="mt-2 flex items-center gap-2">
            <Avatar user={project.ownerId} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{project.ownerId?.name}</p>
              <p className="truncate text-xs text-slate-500">{project.ownerId?.jobTitle}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Timeline</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-800">
            <Calendar className="h-4 w-4 text-slate-400" />
            {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'TBD'} →{' '}
            {project.endDate ? new Date(project.endDate).toLocaleDateString() : 'TBD'}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Milestones */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Milestones</h2>
            {isManagerOrOwner && (
              <Button size="sm" variant="secondary" onClick={() => setMilestoneModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Add milestone
              </Button>
            )}
          </div>
          {milestones.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No milestones defined for this project yet.
            </p>
          ) : (
            <div className="space-y-3">
              {milestones.map((ms) => (
                <div
                  key={ms._id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <Flag
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        ms.status === 'completed' ? 'text-emerald-600' : 'text-blue-600'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{ms.title}</p>
                      {ms.description && (
                        <p className="mt-0.5 text-xs text-slate-500">{ms.description}</p>
                      )}
                      <p className="mt-1 text-xs text-slate-500">
                        Due {new Date(ms.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        ms.status === 'completed'
                          ? 'emerald'
                          : ms.status === 'in_progress'
                            ? 'blue'
                            : 'slate'
                      }
                    >
                      {ms.status.replace('_', ' ')}
                    </Badge>
                    {isManagerOrOwner && (
                      <button
                        type="button"
                        onClick={() => handleToggleMilestone(ms)}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        {ms.status === 'completed' ? 'Reopen' : 'Complete'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Project Members */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Project Team ({members.length})
            </h2>
          </div>

          {isManagerOrOwner && availableToAdd.length > 0 && (
            <form onSubmit={handleAddMember} className="mb-4 flex gap-2">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select workspace member to add...</option>
                {availableToAdd.map((wm) => (
                  <option key={wm.user._id} value={wm.user._id}>
                    {wm.user.name} ({wm.role})
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" loading={addingMember} disabled={!selectedUserId}>
                <UserPlus className="h-3.5 w-3.5" /> Add
              </Button>
            </form>
          )}

          <div className="divide-y divide-slate-100">
            {members.map((m) => {
              const isLead = m.user._id === project.ownerId?._id;
              return (
                <div key={m._id} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar user={m.user} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {m.user.name}
                        {isLead && (
                          <span className="ml-2 text-xs font-normal text-blue-600">(Lead)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{m.user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="slate">{m.workspaceRole}</Badge>
                    {isManagerOrOwner && !isLead && (
                      <button
                        type="button"
                        onClick={() => setRemoveMemberTarget(m)}
                        title="Remove from project"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
      </div>

      <ProjectFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        project={project}
        onSaved={loadProject}
      />

      <Modal
        open={milestoneModalOpen}
        onClose={() => setMilestoneModalOpen(false)}
        title="Add project milestone"
      >
        <form onSubmit={handleCreateMilestone} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
            <input
              type="text"
              value={milestoneForm.title}
              onChange={(e) => setMilestoneForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Beta Release Freeze"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Due Date *</label>
            <input
              type="date"
              value={milestoneForm.dueDate}
              onChange={(e) => setMilestoneForm((p) => ({ ...p, dueDate: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={2}
              value={milestoneForm.description}
              onChange={(e) => setMilestoneForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMilestoneModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingMilestone}>
              Create milestone
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeMemberTarget)}
        onClose={() => setRemoveMemberTarget(null)}
        onConfirm={handleRemoveMember}
        loading={removingMember}
        title="Remove member from project?"
        description={`Remove ${removeMemberTarget?.user?.name} from "${project.name}"? They will lose access to this project's board and tasks.`}
        confirmLabel="Remove member"
      />
    </div>
  );
}
