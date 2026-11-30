import api from './api';

export const authService = {
  getLoginUrl: async () => {
    const res = await api.get('/auth/github/login');
    return res.data;
  },
  getCurrentUser: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  logout: async () => {
    localStorage.removeItem('token');
    await api.post('/auth/logout');
  },
};
