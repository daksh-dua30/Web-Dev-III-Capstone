import api from './api';

export const workspaceService = {
  list: () => api.get('/workspaces'),
  create: (payload) => api.post('/workspaces', payload),
  join: (inviteCode) => api.post('/workspaces/join', { inviteCode }),
  getDetails: (workspaceId) => api.get(`/workspaces/${workspaceId}`),
  update: (workspaceId, payload) => api.put(`/workspaces/${workspaceId}`, payload),
  regenerateInviteCode: (workspaceId) => api.post(`/workspaces/${workspaceId}/invite-code`),
  updateMemberRole: (workspaceId, userId, role) =>
    api.patch(`/workspaces/${workspaceId}/members/${userId}/role`, { role }),
  removeMember: (workspaceId, userId) =>
    api.delete(`/workspaces/${workspaceId}/members/${userId}`),
  getDashboard: (workspaceId) => api.get(`/workspaces/${workspaceId}/dashboard`),
  getActivities: (workspaceId, params) =>
    api.get(`/workspaces/${workspaceId}/activities`, { params }),
};
