import api from './api';

export const deploymentService = {
  getDeployments: async () => {
    const res = await api.get('/deployments');
    return res.data;
  },
  getDeployment: async (id) => {
    const res = await api.get(`/deployments/${id}`);
    return res.data;
  },
  getLogs: async (id) => {
    const res = await api.get(`/deployments/${id}/logs`);
    return res.data;
  },
  restart: async (id) => {
    const res = await api.post(`/deployments/${id}/restart`);
    return res.data;
  },
  rollback: async (id) => {
    const res = await api.post(`/deployments/${id}/rollback`);
    return res.data;
  },
  cancel: async (id) => {
    const res = await api.post(`/deployments/${id}/cancel`);
    return res.data;
  },
};
