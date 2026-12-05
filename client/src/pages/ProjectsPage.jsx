import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Plus, Search, Archive, RotateCcw, Users, Calendar } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { projectService } from '../services/projectService';
import { useDebounce } from '../hooks/useDebounce';
import { Button } from '../components/ui/Button';
import { Badge, PROJECT_STATUS_META } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ProjectFormModal } from '../components/tasks/ProjectFormModal';

export function ProjectsPage() {
  const { workspaceId, isManagerOrOwner } = useWorkspace();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('active');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const loadProjects = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const res = await projectService.list(workspaceId, {
        status: statusFilter,
        q: debouncedSearch || undefined,
      });
      setProjects(res.projects || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, statusFilter, debouncedSearch, showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const nextStatus = archiveTarget.status === 'archived' ? 'active' : 'archived';
      await projectService.update(archiveTarget._id, { status: nextStatus });
      showToast(
        nextStatus === 'archived' ? 'Project archived' : 'Project restored to active',
        'success'
      );
      setArchiveTarget(null);
      loadProjects();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage project timelines, team assignments, and Kanban boards
          </p>
        </div>
        {isManagerOrOwner && (
          <Button
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New project
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[
            { value: 'active', label: 'Active' },
            { value: 'on_hold', label: 'On Hold' },
            { value: 'completed', label: 'Completed' },
            { value: 'archived', label: 'Archived' },
            { value: 'all', label: 'All' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.value
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or key..."
            className="w-full rounded-lg border border-slate-200 py-1.5 pr-3 pl-9 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Project Grid */}
      {loading ? (
        <LoadingState label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No matching projects"
          description={
            isManagerOrOwner
              ? 'Create a new project or adjust your search and status filters.'
              : 'You are not assigned to any projects matching this filter.'
          }
          action={
            isManagerOrOwner && (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" /> Create project
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((proj) => (
            <div
              key={proj._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {proj.key}
                    </span>
                    <Badge tone={PROJECT_STATUS_META[proj.status]?.tone}>
                      {PROJECT_STATUS_META[proj.status]?.label}
                    </Badge>
                  </div>
                  {isManagerOrOwner && (
                    <button
                      type="button"
                      onClick={() => setArchiveTarget(proj)}
                      title={proj.status === 'archived' ? 'Restore project' : 'Archive project'}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      {proj.status === 'archived' ? (
                        <RotateCcw className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>

                <Link
                  to={`/app/projects/${proj._id}`}
                  className="mt-3 block text-base font-semibold text-slate-900 hover:text-blue-600"
                >
                  {proj.name}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                  {proj.description || 'No project description provided.'}
                </p>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-500">
                    <span>
                      {proj.taskStats?.done || 0}/{proj.taskStats?.total || 0} tasks done
                    </span>
                    <span className="font-medium text-slate-700">
                      {proj.taskStats?.progress || 0}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${proj.taskStats?.progress || 0}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <Avatar user={proj.ownerId} size="xs" />
                    <span>{proj.ownerId?.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {proj.memberCount}
                    </span>
                    {proj.endDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(proj.endDate).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <Link
                    to={`/app/projects/${proj._id}`}
                    className="flex-1 rounded-lg border border-slate-200 py-1.5 text-center text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Overview
                  </Link>
                  <Link
                    to={`/app/projects/${proj._id}/board`}
                    className="flex-1 rounded-lg bg-blue-600 py-1.5 text-center text-xs font-medium text-white hover:bg-blue-700"
                  >
                    Kanban Board
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        project={editingProject}
        onSaved={loadProjects}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        loading={archiving}
        variant={archiveTarget?.status === 'archived' ? 'primary' : 'danger'}
        title={
          archiveTarget?.status === 'archived' ? 'Restore project?' : 'Archive project?'
        }
        description={
          archiveTarget?.status === 'archived'
            ? `Restore "${archiveTarget?.name}" back to active status?`
            : `Archive "${archiveTarget?.name}"? Its tasks and milestones will remain preserved and can be restored later.`
        }
        confirmLabel={archiveTarget?.status === 'archived' ? 'Restore' : 'Archive'}
      />
    </div>
  );
}
