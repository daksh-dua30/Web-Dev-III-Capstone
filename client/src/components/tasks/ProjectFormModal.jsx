import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { projectService } from '../../services/projectService';

export function ProjectFormModal({ open, onClose, project = null, onSaved }) {
  const { workspaceId, members } = useWorkspace();
  const { showToast } = useToast();
  const isEdit = Boolean(project);

  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    startDate: '',
    endDate: '',
    status: 'active',
    memberIds: [],
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (project) {
      setForm({
        name: project.name || '',
        key: project.key || '',
        description: project.description || '',
        startDate: project.startDate ? project.startDate.slice(0, 10) : '',
        endDate: project.endDate ? project.endDate.slice(0, 10) : '',
        status: project.status || 'active',
        memberIds: [],
      });
    } else {
      setForm({
        name: '',
        key: '',
        description: '',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '',
        status: 'active',
        memberIds: members.map((m) => m.user?._id).filter(Boolean),
      });
    }
    setError('');
  }, [open, project, members]);

  const handleNameChange = (val) => {
    setForm((prev) => ({
      ...prev,
      name: val,
      key:
        !isEdit && !prev.keyTouched
          ? val
              .replace(/[^a-zA-Z0-9]/g, '')
              .toUpperCase()
              .slice(0, 5)
          : prev.key,
    }));
  };

  const toggleMember = (userId) => {
    setForm((prev) => ({
      ...prev,
      memberIds: prev.memberIds.includes(userId)
        ? prev.memberIds.filter((id) => id !== userId)
        : [...prev.memberIds, userId],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Project name is required');
      return;
    }
    if (!isEdit && form.key.trim().length < 2) {
      setError('Project key must be at least 2 characters');
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError('End date cannot be earlier than start date');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        status: form.status,
      };
      let res;
      if (isEdit) {
        res = await projectService.update(project._id, payload);
        showToast('Project updated', 'success');
      } else {
        res = await projectService.create(workspaceId, {
          ...payload,
          key: form.key.trim().toUpperCase(),
          memberIds: form.memberIds,
        });
        showToast('Project created', 'success');
      }
      onSaved?.(res.project);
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
      title={isEdit ? 'Edit project' : 'Create new project'}
      subtitle={isEdit ? `Key: ${project.key}` : 'Set up timeline, key, and initial team access'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Project Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Core Platform v2"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Key *</label>
            <input
              type="text"
              value={form.key}
              disabled={isEdit}
              maxLength={8}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  key: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                  keyTouched: true,
                }))
              }
              placeholder="CORE"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase focus:border-blue-500 focus:outline-none disabled:bg-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Scope, goals, and key deliverables..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Start Date</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Target End Date</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        {!isEdit && members.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Project Members
            </label>
            <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
              {members.map((m) => (
                <label
                  key={m.user._id}
                  className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-sm hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.memberIds.includes(m.user._id)}
                      onChange={() => toggleMember(m.user._id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium text-slate-800">{m.user.name}</span>
                  </span>
                  <span className="text-xs capitalize text-slate-400">{m.role}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
