import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Paperclip,
  ExternalLink,
  MessageSquare,
  Send,
  Plus,
} from 'lucide-react';
import { taskService } from '../services/projectService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Badge, PRIORITY_META, STATUS_META } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { LoadingState } from '../components/ui/LoadingState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { TaskFormModal } from '../components/tasks/TaskFormModal';

export function TaskDetailPage() {
  const { taskId } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [commentBody, setCommentBody] = useState('');
  const [mentionIds, setMentionIds] = useState([]);
  const [postingComment, setPostingComment] = useState(false);

  const [attachForm, setAttachForm] = useState({ label: '', url: '' });
  const [addingAttach, setAddingAttach] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await taskService.get(taskId);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  if (loading) return <LoadingState label="Loading task details..." />;
  if (error) {
    return (
      <div className="space-y-3">
        <Link to="/app/tasks" className="inline-flex items-center gap-1 text-sm text-blue-600">
          <ArrowLeft className="h-4 w-4" /> Back to tasks
        </Link>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { task, comments, project, myRole, projectMembers } = data;
  const canEditMeta =
    ['owner', 'manager'].includes(myRole) || task.reporterId?._id === user?._id;

  const handleStatusChange = async (newStatus) => {
    try {
      await taskService.update(task._id, { status: newStatus });
      showToast(`Status updated to ${STATUS_META[newStatus]?.label}`, 'success');
      loadTask();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await taskService.remove(task._id);
      showToast('Task deleted', 'success');
      navigate(`/app/projects/${project._id}/board`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddAttachment = async (e) => {
    e.preventDefault();
    if (!attachForm.label.trim() || !attachForm.url.trim()) {
      showToast('Link label and URL are required', 'error');
      return;
    }
    setAddingAttach(true);
    try {
      await taskService.addAttachment(task._id, attachForm);
      setAttachForm({ label: '', url: '' });
      showToast('Attachment added', 'success');
      loadTask();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAddingAttach(false);
    }
  };

  const handleRemoveAttachment = async (attachmentId) => {
    try {
      await taskService.removeAttachment(task._id, attachmentId);
      showToast('Attachment removed', 'success');
      loadTask();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleMention = (uid) => {
    setMentionIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      await taskService.addComment(task._id, {
        body: commentBody.trim(),
        mentions: mentionIds,
      });
      setCommentBody('');
      setMentionIds([]);
      showToast('Comment posted', 'success');
      loadTask();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
            <Link to={`/app/projects/${project._id}/board`} className="hover:text-slate-800">
              ← {project.key} Board
            </Link>
            <span>/</span>
            <span>Task Detail</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{task.title}</h1>
        </div>

        <div className="flex items-center gap-2">
          {canEditMeta && (
            <>
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" /> Edit
              </Button>
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Description, Attachments, Comments */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
              {task.description || 'No description provided.'}
            </p>
            {task.labels?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {task.labels.map((lbl) => (
                  <span
                    key={lbl}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600"
                  >
                    {lbl}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Attachments */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <Paperclip className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                Attachments & Reference Links ({task.attachments?.length || 0})
              </h2>
            </div>

            {task.attachments?.length > 0 && (
              <div className="mb-4 space-y-2">
                {task.attachments.map((att) => (
                  <div
                    key={att._id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
                      >
                        {att.label} <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <p className="text-[11px] text-slate-500">
                        Added by {att.addedBy?.name || 'Member'} ·{' '}
                        {new Date(att.addedAt).toLocaleString()}
                      </p>
                    </div>
                    {(canEditMeta || att.addedBy?._id === user?._id) && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att._id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddAttachment} className="grid gap-2 sm:grid-cols-5">
              <input
                type="text"
                value={attachForm.label}
                onChange={(e) => setAttachForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="Label (e.g. Design Spec)"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none sm:col-span-2"
              />
              <input
                type="url"
                value={attachForm.url}
                onChange={(e) => setAttachForm((p) => ({ ...p, url: e.target.value }))}
                placeholder="https://..."
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none sm:col-span-2"
              />
              <Button type="submit" size="sm" variant="secondary" loading={addingAttach}>
                <Plus className="h-3.5 w-3.5" /> Add link
              </Button>
            </form>
          </section>

          {/* Comments */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                Discussion ({comments.length})
              </h2>
            </div>

            {comments.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">
                No comments yet. Start the discussion below.
              </p>
            ) : (
              <div className="mb-5 space-y-4">
                {comments.map((c) => (
                  <div key={c._id} className="flex gap-3">
                    <Avatar user={c.userId} size="sm" className="mt-0.5" />
                    <div className="flex-1 rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {c.userId?.name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{c.body}</p>
                      {c.mentions?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {c.mentions.map((m) => (
                            <span
                              key={m._id}
                              className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700"
                            >
                              @{m.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddComment} className="space-y-3 border-t border-slate-100 pt-4">
              <textarea
                rows={3}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a comment or progress update..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              {projectMembers.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-400">Notify (@mention):</span>
                  {projectMembers
                    .filter((m) => m._id !== user?._id)
                    .map((m) => {
                      const active = mentionIds.includes(m._id);
                      return (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => toggleMention(m._id)}
                          className={`rounded-md border px-2 py-0.5 text-xs ${
                            active
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          @{m.name}
                        </button>
                      );
                    })}
                </div>
              )}
              <div className="flex justify-end">
                <Button type="submit" loading={postingComment} disabled={!commentBody.trim()}>
                  <Send className="h-3.5 w-3.5" /> Post comment
                </Button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Metadata Sidebar */}
        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Status</label>
              <select
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs font-medium text-slate-500">Priority</span>
              <Badge tone={PRIORITY_META[task.priority]?.tone}>
                {PRIORITY_META[task.priority]?.label}
              </Badge>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs font-medium text-slate-500">Due Date</span>
              <span className="text-sm text-slate-800">
                {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'None'}
              </span>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <span className="mb-2 block text-xs font-medium text-slate-500">Assignees</span>
              {task.assigneeIds?.length > 0 ? (
                <div className="space-y-2">
                  {task.assigneeIds.map((u) => (
                    <div key={u._id} className="flex items-center gap-2">
                      <Avatar user={u} size="xs" />
                      <span className="text-sm text-slate-800">{u.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-400">Unassigned</span>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <span className="mb-1.5 block text-xs font-medium text-slate-500">Reporter</span>
              <div className="flex items-center gap-2">
                <Avatar user={task.reporterId} size="xs" />
                <span className="text-sm text-slate-800">{task.reporterId?.name}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-400">
              <p>Created {new Date(task.createdAt).toLocaleString()}</p>
              <p>Updated {new Date(task.updatedAt).toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      <TaskFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        task={task}
        projectMembers={projectMembers}
        onSaved={loadTask}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete task?"
        description={`Permanently delete "${task.title}" and all of its comments? This cannot be undone.`}
        confirmLabel="Delete task"
      />
    </div>
  );
}
