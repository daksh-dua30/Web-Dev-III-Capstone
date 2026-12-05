import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Plus,
  LayoutGrid,
  List,
  Search,
  MessageSquare,
  Paperclip,
  Calendar,
  ArrowLeft,
} from 'lucide-react';
import { projectService, taskService } from '../services/projectService';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Badge, PRIORITY_META, STATUS_META } from '../components/ui/Badge';
import { AvatarGroup } from '../components/ui/Avatar';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { TaskFormModal } from '../components/tasks/TaskFormModal';

const COLUMNS = [
  { id: 'todo', title: 'To Do', dot: 'bg-slate-400' },
  { id: 'in_progress', title: 'In Progress', dot: 'bg-blue-600' },
  { id: 'review', title: 'Review', dot: 'bg-amber-500' },
  { id: 'done', title: 'Done', dot: 'bg-emerald-600' },
];

export function KanbanBoardPage() {
  const { projectId } = useParams();
  const { showToast } = useToast();

  const [project, setProject] = useState(null);
  const [projectMembers, setProjectMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('board');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState('todo');
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, tasksRes] = await Promise.all([
        projectService.get(projectId),
        taskService.listByProject(projectId, {
          q: debouncedSearch || undefined,
          assigneeId: assigneeFilter !== 'all' ? assigneeFilter : undefined,
          priority: priorityFilter !== 'all' ? priorityFilter : undefined,
        }),
      ]);
      setProject(projRes.project);
      setProjectMembers(projRes.members.map((m) => m.user));
      setTasks(tasksRes.tasks || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, debouncedSearch, assigneeFilter, priorityFilter, showToast]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const handleStatusChange = async (taskId, newStatus) => {
    const previous = tasks;
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)));
    try {
      await taskService.update(taskId, { status: newStatus });
      showToast(`Moved to ${STATUS_META[newStatus]?.label}`, 'success');
    } catch (err) {
      setTasks(previous);
      showToast(err.message, 'error');
    }
  };

  const handleDrop = async (columnId) => {
    setDragOverColumn(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t._id === draggedTaskId);
    setDraggedTaskId(null);
    if (task && task.status !== columnId) {
      await handleStatusChange(task._id, columnId);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Link
            to={`/app/projects/${projectId}`}
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {project?.name || 'Project'} overview
          </Link>
          <div className="flex items-center gap-2.5">
            {project && (
              <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {project.key}
              </span>
            )}
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {project ? `${project.name} Board` : 'Kanban Board'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'board'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>
          <Button
            onClick={() => {
              setDefaultStatus('todo');
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add task
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tasks by title or label..."
            className="w-full rounded-lg border border-slate-200 py-1.5 pr-3 pl-9 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All assignees</option>
          {projectMembers.map((u) => (
            <option key={u._id} value={u._id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading project tasks..." />
      ) : viewMode === 'board' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.id);
            const isDropTarget = dragOverColumn === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverColumn(col.id);
                }}
                onDragLeave={() => setDragOverColumn(null)}
                onDrop={() => handleDrop(col.id)}
                className={`flex min-h-[420px] flex-col rounded-xl border p-3 transition-colors ${
                  isDropTarget
                    ? 'border-blue-400 bg-blue-50/40'
                    : 'border-slate-200 bg-slate-100/70'
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                      {col.title}
                    </h2>
                    <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDefaultStatus(col.id);
                      setModalOpen(true);
                    }}
                    title={`Add task to ${col.title}`}
                    className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 px-3 py-8 text-center text-xs text-slate-400">
                      No tasks in {col.title}
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const isOverdue =
                        task.dueDate &&
                        new Date(task.dueDate) < new Date() &&
                        task.status !== 'done';
                      return (
                        <div
                          key={task._id}
                          draggable
                          onDragStart={() => setDraggedTaskId(task._id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverColumn(null);
                          }}
                          className="cursor-grab rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs transition-shadow hover:shadow-sm active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge tone={PRIORITY_META[task.priority]?.tone}>
                              {PRIORITY_META[task.priority]?.label}
                            </Badge>
                            <select
                              value={task.status}
                              aria-label={`Change status for ${task.title}`}
                              onChange={(e) => handleStatusChange(task._id, e.target.value)}
                              className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-600 focus:border-blue-500 focus:outline-none"
                            >
                              {COLUMNS.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.title}
                                </option>
                              ))}
                            </select>
                          </div>

                          <Link
                            to={`/app/tasks/${task._id}`}
                            className="mt-2 block text-sm font-medium text-slate-900 hover:text-blue-600"
                          >
                            {task.title}
                          </Link>

                          {task.labels?.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {task.labels.slice(0, 3).map((label) => (
                                <span
                                  key={label}
                                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                                >
                                  {label}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                            <AvatarGroup users={task.assigneeIds} max={3} />
                            <div className="flex items-center gap-2.5 text-xs text-slate-400">
                              {task.commentCount > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="h-3 w-3" /> {task.commentCount}
                                </span>
                              )}
                              {task.attachments?.length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  <Paperclip className="h-3 w-3" /> {task.attachments.length}
                                </span>
                              )}
                              {task.dueDate && (
                                <span
                                  className={`inline-flex items-center gap-1 ${
                                    isOverdue ? 'font-medium text-rose-600' : ''
                                  }`}
                                >
                                  <Calendar className="h-3 w-3" />
                                  {new Date(task.dueDate).toLocaleDateString(undefined, {
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={List}
          title="No tasks found"
          description="Try clearing filters or create a new task."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assignees</th>
                  <th className="px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => (
                  <tr key={task._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/app/tasks/${task._id}`}
                        className="font-medium text-slate-900 hover:text-blue-600"
                      >
                        {task.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(task._id, e.target.value)}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={PRIORITY_META[task.priority]?.tone}>
                        {PRIORITY_META[task.priority]?.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <AvatarGroup users={task.assigneeIds} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultProjectId={projectId}
        defaultStatus={defaultStatus}
        projectMembers={projectMembers}
        onSaved={loadBoard}
      />
    </div>
  );
}
