import { useCallback, useEffect, useState } from 'react';
import { Activity as ActivityIcon } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { workspaceService } from '../services/workspaceService';
import { projectService } from '../services/projectService';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';

export function ActivityPage() {
  const { workspaceId } = useWorkspace();
  const { showToast } = useToast();

  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadFeed = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const [actRes, projRes] = await Promise.all([
        workspaceService.getActivities(workspaceId, {
          projectId: projectFilter !== 'all' ? projectFilter : undefined,
          limit: 60,
        }),
        projectService.list(workspaceId, { status: 'all' }),
      ]);
      setActivities(actRes.activities || []);
      setProjects(projRes.projects || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, projectFilter, showToast]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Activity Feed</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Audit trail of project updates, task transitions, comments, and milestones
          </p>
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="all">All accessible projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              [{p.key}] {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading workspace activity..." />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activity recorded yet"
          description="Updates to projects, tasks, and milestones will appear here."
        />
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {activities.map((item) => (
            <div key={item._id} className="flex items-start gap-3 px-5 py-4">
              <Avatar user={item.actorId} size="sm" className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">{item.actorId?.name}</span>{' '}
                  {item.summary}
                </p>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                  {item.projectId && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                      {item.projectId.key}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
