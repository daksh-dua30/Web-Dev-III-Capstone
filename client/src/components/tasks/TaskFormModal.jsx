import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { taskService } from '../../services/projectService';

export function TaskFormModal({
  open,
  onClose,
  task = null,
  projects = [],
  defaultProjectId = '',
  defaultStatus = 'todo',
  projectMembers = null,
  onSaved,
}) {
  const { members } = useWorkspace();
  const { showToast } = useToast();
  const isEdit = Boolean(task);

  const [form, setForm] = useState({
    projectId: '',
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
    dueDate: '',
    labelsText: '',
    assigneeIds: [],
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const assignableUsers = projectMembers
    ? projectMembers
    : members.map((m) => m.user).filter(Boolean);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setForm({
        projectId: task.projectId?._id || task.projectId || '',
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'medium',
        status: task.status || 'todo',
        dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
        labelsText: (task.labels || []).join(', '),
        assigneeIds: (task.assigneeIds || []).map((u) => u._id || u),
      });
    } else {
      setForm({
        projectId: defaultProjectId || projects[0]?._id || '',
        title: '',
        description: '',
        priority: 'medium',
        status: defaultStatus || 'todo',
        dueDate: '',
        labelsText: '',
        assigneeIds: [],
      });
    }
    setError('');
  }, [open, task, defaultProjectId, defaultStatus, projects]);

  const toggleAssignee = (uid) => {
    setForm((prev) => ({
      ...prev,
      assigneeIds: prev.assigneeIds.includes(uid)
        ? prev.assigneeIds.filter((id) => id !== uid)
        : [...prev.assigneeIds, uid],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isEdit && !form.projectId) {
      setError('Please select a project');
      return;
    }
    if (!form.title.trim()) {
      setError('Task title is required');
      return;
    }

    const labels = form.labelsText
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate || null,
        labels,
        assigneeIds: form.assigneeIds,
      };

      const res = isEdit
        ? await taskService.update(task._id, payload)
        : await taskService.create(form.projectId, payload);

      showToast(isEdit ? 'Task updated' : 'Task created', 'success');
      onSaved?.(res.task);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit task' : 'Create task'}
      subtitle="Assign team members, priority, due date, and labels"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {!isEdit && !defaultProjectId && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Project *</label>
            <select
              value={form.projectId}
              onChange={(e) => setForm((prev) => ({ ...prev, projectId: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  [{p.key}] {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="e.g. Finalize API rate-limiter configuration"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Acceptance criteria, context, or links..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Due Date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Labels <span className="font-normal text-slate-400">(comma separated)</span>
          </label>
          <input
            type="text"
            value={form.labelsText}
            onChange={(e) => setForm((prev) => ({ ...prev, labelsText: e.target.value }))}
            placeholder="backend, security, ui"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        {assignableUsers.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Assignees</label>
            <div className="flex flex-wrap gap-2">
              {assignableUsers.map((u) => {
                const selected = form.assigneeIds.includes(u._id);
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => toggleAssignee(u._id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {u.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save task' : 'Create task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
