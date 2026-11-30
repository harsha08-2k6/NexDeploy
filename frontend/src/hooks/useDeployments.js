import { useState, useEffect } from 'react';
import { deploymentService } from '../services/deploymentService';

export const useDeployments = () => {
  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDeployments = async () => {
    try {
      setLoading(true);
      const data = await deploymentService.getDeployments();
      setDeployments(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to fetch deployments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeployments();
  }, []);

  return { deployments, loading, error, refetch: fetchDeployments };
};
