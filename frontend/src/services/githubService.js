import api from './api';

export const githubService = {
  getRepositories: async () => {
    const res = await api.get('/github/repositories');
    return res.data;
  },
  getBranches: async (owner, repo) => {
    const res = await api.get(`/github/repositories/${owner}/${repo}/branches`);
    return res.data;
  },
  getContents: async (owner, repo, path = '', ref = 'main') => {
    const res = await api.get(`/github/repositories/${owner}/${repo}/contents?path=${path}&ref=${ref}`);
    return res.data;
  },
  analyzeRepository: async (owner, repo, branch = 'main') => {
    const res = await api.post('/github/analyze', { owner, repo, branch });
    return res.data;
  },
};
