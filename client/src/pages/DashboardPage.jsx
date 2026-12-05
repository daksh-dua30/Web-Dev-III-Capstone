import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Flag,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { workspaceService } from '../services/workspaceService';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge, PRIORITY_META, PROJECT_STATUS_META, STATUS_META } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';

function formatDate(dateStr) {
  if (!dateStr) return 'No date';
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function DashboardPage() {
  const { workspaceId, workspace } = useWorkspace();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    setLoading(true);
    setError('');
    workspaceService
      .getDashboard(workspaceId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId]);

  if (loading) return <LoadingState label="Loading workspace dashboard..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const { metrics, projectProgress, assignedToMe, overdueTasks, upcomingMilestones, recentActivity } =
    data;

  const statCards = [
    {
      label: 'Active Projects',
      value: metrics.activeProjects,
      sub: `${metrics.totalProjects} total accessible`,
      icon: FolderKanban,
      tone: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Tasks Completed',
      value: `${metrics.completedTasks}/${metrics.totalTasks}`,
      sub:
        metrics.totalTasks > 0
          ? `${Math.round((metrics.completedTasks / metrics.totalTasks) * 100)}% completion rate`
          : 'No tasks yet',
      icon: CheckCircle2,
      tone: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Assigned to Me',
      value: metrics.assignedToMeCount,
      sub: 'Open tasks on your plate',
      icon: Clock,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Overdue Tasks',
      value: metrics.overdueCount,
      sub: metrics.overdueCount > 0 ? 'Requires attention' : 'All timelines on track',
      icon: AlertCircle,
      tone: metrics.overdueCount > 0 ? 'text-rose-600 bg-rose-50' : 'text-slate-500 bg-slate-100',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {workspace?.name || 'Dashboard'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Workspace delivery overview, assigned work, and upcoming milestones
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/app/projects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View projects
          </Link>
          <Link
            to="/app/tasks"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            All tasks <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold text-slate-900">{card.value}</p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Project Progress + Assigned to Me */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Project Progress</h2>
              <Link to="/app/projects" className="text-xs font-medium text-blue-600 hover:underline">
                Manage projects
              </Link>
            </div>
            {projectProgress.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No active projects"
                description="Create a project or ask a workspace manager to add you to one."
              />
            ) : (
              <div className="space-y-4">
                {projectProgress.map((proj) => (
                  <div
                    key={proj._id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                          {proj.key}
                        </span>
                        <Link
                          to={`/app/projects/${proj._id}`}
                          className="text-sm font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {proj.name}
                        </Link>
                        <Badge tone={PROJECT_STATUS_META[proj.status]?.tone}>
                          {PROJECT_STATUS_META[proj.status]?.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>
                          {proj.doneTasks}/{proj.totalTasks} tasks
                        </span>
                        <Link
                          to={`/app/projects/${proj._id}/board`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          Board →
                        </Link>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${proj.percent}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-xs font-medium text-slate-700">
                        {proj.percent}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Assigned to Me */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Assigned to Me</h2>
              <Link to="/app/tasks" className="text-xs font-medium text-blue-600 hover:underline">
                View all tasks
              </Link>
            </div>
            {assignedToMe.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No open tasks are currently assigned to you.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {assignedToMe.map((task) => (
                  <Link
                    key={task._id}
                    to={`/app/tasks/${task._id}`}
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {task.projectId?.key} · Due {formatDate(task.dueDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={PRIORITY_META[task.priority]?.tone}>
                        {PRIORITY_META[task.priority]?.label}
                      </Badge>
                      <Badge tone={STATUS_META[task.status]?.tone}>
                        {STATUS_META[task.status]?.label}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Overdue, Milestones, Activity */}
        <div className="space-y-6">
          {overdueTasks.length > 0 && (
            <section className="rounded-xl border border-rose-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-rose-700">Overdue Tasks</h2>
              <div className="mt-3 space-y-2.5">
                {overdueTasks.map((task) => (
                  <Link
                    key={task._id}
                    to={`/app/tasks/${task._id}`}
                    className="block rounded-lg border border-rose-100 bg-rose-50/50 p-2.5 hover:bg-rose-50"
                  >
                    <p className="truncate text-xs font-semibold text-slate-900">{task.title}</p>
                    <p className="mt-0.5 text-[11px] text-rose-600">
                      {task.projectId?.key} · Due {formatDate(task.dueDate)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Milestones</h2>
              <Link to="/app/calendar" className="text-xs font-medium text-blue-600 hover:underline">
                Calendar
              </Link>
            </div>
            {upcomingMilestones.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">No upcoming milestones scheduled.</p>
            ) : (
              <div className="space-y-3">
                {upcomingMilestones.map((ms) => (
                  <div key={ms._id} className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                      <Flag className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{ms.title}</p>
                      <p className="text-xs text-slate-500">
                        {ms.projectId?.key} · Due {formatDate(ms.dueDate)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
              <Link to="/app/activity" className="text-xs font-medium text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">No recent workspace activity.</p>
            ) : (
              <div className="space-y-3">
                {recentActivity.slice(0, 6).map((act) => (
                  <div key={act._id} className="flex items-start gap-2.5">
                    <Avatar user={act.actorId} size="xs" className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed text-slate-700">
                        <span className="font-semibold text-slate-900">{act.actorId?.name}</span>{' '}
                        {act.summary}
                      </p>
                      <p className="text-[11px] text-slate-400">{formatDate(act.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
