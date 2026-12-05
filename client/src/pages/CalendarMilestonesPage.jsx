import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Flag, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { milestoneService, projectService, taskService } from '../services/projectService';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateKey(d) {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function CalendarMilestonesPage() {
  const { workspaceId, isManagerOrOwner } = useWorkspace();
  const { showToast } = useToast();

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [tasks, setTasks] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ projectId: '', title: '', description: '', dueDate: '' });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCalendar = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const [tasksRes, msRes, projRes] = await Promise.all([
        taskService.listByWorkspace(workspaceId),
        milestoneService.listByWorkspace(workspaceId),
        projectService.list(workspaceId, { status: 'active' }),
      ]);
      setTasks(tasksRes.tasks || []);
      setMilestones(msRes.milestones || []);
      setProjects(projRes.projects || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, showToast]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const calendarCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDay; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(new Date(year, month, day));
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [cursor]);

  const itemsByDate = useMemo(() => {
    const map = {};
    for (const ms of milestones) {
      if (!ms.dueDate) continue;
      const key = dateKey(ms.dueDate);
      if (!map[key]) map[key] = [];
      map[key].push({ kind: 'milestone', item: ms });
    }
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const key = dateKey(t.dueDate);
      if (!map[key]) map[key] = [];
      map[key].push({ kind: 'task', item: t });
    }
    return map;
  }, [milestones, tasks]);

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    if (!form.projectId || !form.title.trim() || !form.dueDate) {
      showToast('Project, title, and due date are required', 'error');
      return;
    }
    setSaving(true);
    try {
      await milestoneService.create(form.projectId, {
        title: form.title.trim(),
        description: form.description.trim(),
        dueDate: form.dueDate,
      });
      showToast('Milestone created', 'success');
      setForm({ projectId: '', title: '', description: '', dueDate: '' });
      setModalOpen(false);
      loadCalendar();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMilestone = async (ms) => {
    const next = ms.status === 'completed' ? 'in_progress' : 'completed';
    try {
      await milestoneService.update(ms._id, { status: next });
      showToast(`Milestone updated`, 'success');
      loadCalendar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteMilestone = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await milestoneService.remove(deleteTarget._id);
      showToast('Milestone deleted', 'success');
      setDeleteTarget(null);
      loadCalendar();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const todayKey = dateKey(new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Calendar & Milestones
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Track upcoming task due dates and project release milestones
          </p>
        </div>
        {isManagerOrOwner && (
          <Button
            onClick={() => {
              setForm({
                projectId: projects[0]?._id || '',
                title: '',
                description: '',
                dueDate: '',
              });
              setModalOpen(true);
            }}
            disabled={projects.length === 0}
          >
            <Plus className="h-4 w-4" /> New milestone
          </Button>
        )}
      </div>

      {loading ? (
        <LoadingState label="Loading schedule..." />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Monthly Grid */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 xl:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const now = new Date();
                    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                  }}
                >
                  Today
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-200 pb-2 text-center text-xs font-medium text-slate-500">
              {DAYS.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 border-b border-l border-r border-slate-100">
              {calendarCells.map((dateObj, idx) => {
                if (!dateObj) {
                  return <div key={`empty-${idx}`} className="min-h-[96px] bg-slate-50/60" />;
                }
                const key = dateKey(dateObj);
                const entries = itemsByDate[key] || [];
                const isToday = key === todayKey;

                return (
                  <div key={key} className="min-h-[96px] p-1.5">
                    <div className="mb-1 flex justify-end">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                          isToday ? 'bg-blue-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        {dateObj.getDate()}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {entries.slice(0, 3).map((entry) =>
                        entry.kind === 'milestone' ? (
                          <div
                            key={`ms-${entry.item._id}`}
                            title={entry.item.title}
                            className="truncate rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700"
                          >
                            ★ {entry.item.title}
                          </div>
                        ) : (
                          <Link
                            key={`t-${entry.item._id}`}
                            to={`/app/tasks/${entry.item._id}`}
                            title={entry.item.title}
                            className={`block truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              entry.item.status === 'done'
                                ? 'bg-emerald-50 text-emerald-700 line-through'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {entry.item.title}
                          </Link>
                        )
                      )}
                      {entries.length > 3 && (
                        <span className="block px-1 text-[10px] text-slate-400">
                          +{entries.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Milestones Timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              Milestones ({milestones.length})
            </h2>
            {milestones.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No milestones scheduled yet.
              </p>
            ) : (
              <div className="space-y-3">
                {milestones.map((ms) => (
                  <div
                    key={ms._id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <Flag
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            ms.status === 'completed' ? 'text-emerald-600' : 'text-blue-600'
                          }`}
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{ms.title}</p>
                          <p className="text-xs text-slate-500">
                            {ms.projectId?.key} · {new Date(ms.dueDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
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
                    </div>
                    {ms.description && (
                      <p className="mt-2 text-xs text-slate-600">{ms.description}</p>
                    )}
                    {isManagerOrOwner && (
                      <div className="mt-3 flex items-center justify-end gap-3 border-t border-slate-200/60 pt-2">
                        <button
                          type="button"
                          onClick={() => handleToggleMilestone(ms)}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          {ms.status === 'completed' ? 'Mark in progress' : 'Mark complete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ms)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Delete milestone"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create milestone">
        <form onSubmit={handleCreateMilestone} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Project *</label>
            <select
              value={form.projectId}
              onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))}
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
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Production Cutover"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Due Date *</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create milestone
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMilestone}
        loading={deleting}
        title="Delete milestone?"
        description={`Delete milestone "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
