import api from './api';

export const projectService = {
  getProjects: async () => {
    const res = await api.get('/projects');
    return res.data;
  },
  getProject: async (id) => {
    const res = await api.get(`/projects/${id}`);
    return res.data;
  },
  getProjectEnv: async (id) => {
    const res = await api.get(`/projects/${id}/env`);
    return res.data;
  },
  createProject: async (data) => {
    const res = await api.post('/projects', data);
    return res.data;
  },
  updateProject: async (id, data) => {
    const res = await api.patch(`/projects/${id}`, data);
    return res.data;
  },
  deleteProject: async (id) => {
    const res = await api.delete(`/projects/${id}`);
    return res.data;
  },
  analyzeProject: async (id) => {
    const res = await api.post(`/projects/${id}/analyze`);
    return res.data;
  },
  deployProject: async (id) => {
    const res = await api.post(`/projects/${id}/deploy`);
    return res.data;
  },
  restartProject: async (id) => {
    const res = await api.post(`/projects/${id}/restart`);
    return res.data;
  },
  stopProject: async (id) => {
    const res = await api.post(`/projects/${id}/stop`);
    return res.data;
  },
};
