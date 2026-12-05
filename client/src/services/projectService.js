import api from './api';

export const projectService = {
  list: (workspaceId, params) => api.get(`/workspaces/${workspaceId}/projects`, { params }),
  create: (workspaceId, payload) => api.post(`/workspaces/${workspaceId}/projects`, payload),
  get: (projectId) => api.get(`/projects/${projectId}`),
  update: (projectId, payload) => api.put(`/projects/${projectId}`, payload),
  addMember: (projectId, userId) => api.post(`/projects/${projectId}/members`, { userId }),
  removeMember: (projectId, userId) => api.delete(`/projects/${projectId}/members/${userId}`),
};

export const taskService = {
  listByWorkspace: (workspaceId, params) => api.get(`/workspaces/${workspaceId}/tasks`, { params }),
  listByProject: (projectId, params) => api.get(`/projects/${projectId}/tasks`, { params }),
  create: (projectId, payload) => api.post(`/projects/${projectId}/tasks`, payload),
  get: (taskId) => api.get(`/tasks/${taskId}`),
  update: (taskId, payload) => api.patch(`/tasks/${taskId}`, payload),
  remove: (taskId) => api.delete(`/tasks/${taskId}`),
  addAttachment: (taskId, payload) => api.post(`/tasks/${taskId}/attachments`, payload),
  removeAttachment: (taskId, attachmentId) =>
    api.delete(`/tasks/${taskId}/attachments/${attachmentId}`),
  addComment: (taskId, payload) => api.post(`/tasks/${taskId}/comments`, payload),
};

export const milestoneService = {
  listByWorkspace: (workspaceId) => api.get(`/workspaces/${workspaceId}/milestones`),
  listByProject: (projectId) => api.get(`/projects/${projectId}/milestones`),
  create: (projectId, payload) => api.post(`/projects/${projectId}/milestones`, payload),
  update: (milestoneId, payload) => api.patch(`/milestones/${milestoneId}`, payload),
  remove: (milestoneId) => api.delete(`/milestones/${milestoneId}`),
};

export const notificationService = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (notificationId) => api.patch(`/notifications/${notificationId}/read`),
  markAllRead: (workspaceId) =>
    api.patch('/notifications/read-all', {}, { headers: { 'x-workspace-id': workspaceId } }),
};
