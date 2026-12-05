import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { notificationService } from '../services/projectService';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';

export function NotificationsPage() {
  const { workspaceId, refreshUnreadCount } = useWorkspace();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const res = await notificationService.list({
        workspaceId,
        unreadOnly: unreadOnly ? 'true' : undefined,
      });
      setNotifications(res.notifications || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, unreadOnly, showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      refreshUnreadCount();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead(workspaceId);
      showToast('All notifications marked as read', 'success');
      await Promise.all([loadNotifications(), refreshUnreadCount()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const getTargetLink = (n) => {
    if (n.entityType === 'task' && n.entityId) return `/app/tasks/${n.entityId}`;
    if (n.entityType === 'project' && n.entityId) return `/app/projects/${n.entityId}`;
    return '/app/dashboard';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Updates for task assignments, status changes, comments, and @mentions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setUnreadOnly(false)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                !unreadOnly ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setUnreadOnly(true)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                unreadOnly ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
              }`}
            >
              Unread
            </button>
          </div>
          <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
          description="You are all caught up across your workspace."
        />
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {notifications.map((n) => {
            const isUnread = !n.readAt;
            return (
              <div
                key={n._id}
                className={`flex items-start justify-between gap-4 px-5 py-4 ${
                  isUnread ? 'bg-blue-50/30' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Avatar user={n.actorId} size="sm" className="mt-0.5" />
                  <div>
                    <Link
                      to={getTargetLink(n)}
                      onClick={() => {
                        if (isUnread) handleMarkRead(n._id);
                      }}
                      className="text-sm font-medium text-slate-900 hover:text-blue-600"
                    >
                      {n.message}
                    </Link>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                {isUnread && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="shrink-0 text-xs font-medium text-blue-600 hover:underline"
                  >
                    Mark read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
