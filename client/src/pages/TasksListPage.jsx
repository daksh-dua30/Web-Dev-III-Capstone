import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Plus, Search } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { projectService, taskService } from '../services/projectService';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Badge, PRIORITY_META, STATUS_META } from '../components/ui/Badge';
import { AvatarGroup } from '../components/ui/Avatar';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { TaskFormModal } from '../components/tasks/TaskFormModal';

export function TasksListPage() {
  const { workspaceId, members } = useWorkspace();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [projectFilter, setProjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [assignedToMe, setAssignedToMe] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        taskService.listByWorkspace(workspaceId, {
          q: debouncedSearch || undefined,
          projectId: projectFilter !== 'all' ? projectFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          priority: priorityFilter !== 'all' ? priorityFilter : undefined,
          assigneeId: assigneeFilter !== 'all' ? assigneeFilter : undefined,
          assignedToMe: assignedToMe ? 'true' : undefined,
        }),
        projectService.list(workspaceId, { status: 'active' }),
      ]);
      setTasks(tasksRes.tasks || []);
      setProjects(projectsRes.projects || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [
    workspaceId,
    debouncedSearch,
    projectFilter,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    assignedToMe,
    showToast,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (taskId, newStatus) => {
    const prev = tasks;
    setTasks((list) => list.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)));
    try {
      await taskService.update(taskId, { status: newStatus });
      showToast(`Status updated to ${STATUS_META[newStatus]?.label}`, 'success');
    } catch (err) {
      setTasks(prev);
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Tasks</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Filter, update, and track tasks across all your workspace projects
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} disabled={projects.length === 0}>
          <Plus className="h-4 w-4" /> New task
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-lg border border-slate-200 py-1.5 pr-3 pl-9 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              [{p.key}] {p.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="review">Review</option>
          <option value="done">Done</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">Any assignee</option>
          {members.map((m) => (
            <option key={m.user._id} value={m.user._id}>
              {m.user.name}
            </option>
          ))}
        </select>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
          <input
            type="checkbox"
            checked={assignedToMe}
            onChange={(e) => setAssignedToMe(e.target.checked)}
            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Assigned to me
        </label>
      </div>

      {loading ? (
        <LoadingState label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match your filters"
          description="Adjust filters or create a new task in an active project."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assignees</th>
                  <th className="px-4 py-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const isOverdue =
                    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
                  return (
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
                        <Link
                          to={`/app/projects/${task.projectId?._id}/board`}
                          className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700 hover:bg-slate-200"
                        >
                          {task.projectId?.key}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="review">Review</option>
                          <option value="done">Done</option>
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
                      <td
                        className={`px-4 py-3 text-xs ${
                          isOverdue ? 'font-medium text-rose-600' : 'text-slate-500'
                        }`}
                      >
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        projects={projects}
        onSaved={loadData}
      />
    </div>
  );
}
