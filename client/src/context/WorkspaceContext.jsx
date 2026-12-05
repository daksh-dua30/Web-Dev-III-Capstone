import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { workspaceService } from '../services/workspaceService';
import { notificationService } from '../services/projectService';

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { user, workspaces, isAuthenticated } = useAuth();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    () => localStorage.getItem('cadence_workspace_id') || ''
  );
  const [workspace, setWorkspace] = useState(null);
  const [myRole, setMyRole] = useState('member');
  const [members, setMembers] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const selectWorkspace = useCallback((workspaceId) => {
    if (workspaceId) {
      localStorage.setItem('cadence_workspace_id', workspaceId);
    } else {
      localStorage.removeItem('cadence_workspace_id');
    }
    setActiveWorkspaceId(workspaceId || '');
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setWorkspace(null);
      setMembers([]);
      setUnreadCount(0);
      return;
    }

    if (workspaces.length > 0) {
      const valid = workspaces.some((w) => w.workspace._id === activeWorkspaceId);
      if (!valid) {
        selectWorkspace(workspaces[0].workspace._id);
      }
    } else {
      selectWorkspace('');
      setWorkspace(null);
      setMembers([]);
    }
  }, [isAuthenticated, workspaces, activeWorkspaceId, selectWorkspace]);

  const refreshWorkspace = useCallback(async () => {
    if (!isAuthenticated || !activeWorkspaceId) return;
    setLoadingWorkspace(true);
    try {
      const [details, notifData] = await Promise.all([
        workspaceService.getDetails(activeWorkspaceId),
        notificationService.list({ workspaceId: activeWorkspaceId }),
      ]);
      setWorkspace(details.workspace);
      setMyRole(details.myRole);
      setMembers(details.members || []);
      setUnreadCount(notifData.unreadCount || 0);
    } catch {
      setWorkspace(null);
      setMembers([]);
    } finally {
      setLoadingWorkspace(false);
    }
  }, [isAuthenticated, activeWorkspaceId]);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated || !activeWorkspaceId) return;
    try {
      const notifData = await notificationService.list({ workspaceId: activeWorkspaceId });
      setUnreadCount(notifData.unreadCount || 0);
    } catch {
      // Ignore transient polling failures
    }
  }, [isAuthenticated, activeWorkspaceId]);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace, user]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaceId: activeWorkspaceId,
        workspace,
        myRole,
        members,
        unreadCount,
        loadingWorkspace,
        selectWorkspace,
        refreshWorkspace,
        refreshUnreadCount,
        isOwner: myRole === 'owner',
        isManagerOrOwner: myRole === 'owner' || myRole === 'manager',
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
