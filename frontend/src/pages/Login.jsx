import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { Github, AlertCircle } from 'lucide-react';
import Button from '../components/common/Button';

const Login = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
    const params = new URLSearchParams(location.search);
    if (params.get('error')) {
      setError('GitHub authentication failed or was cancelled. Please try again.');
    }
  }, [user, navigate, location]);

  const handleGitHubLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await authService.getLoginUrl();
      if (data && data.url) {
        window.location.href = data.url;
      } else {
        setError('Could not retrieve login URL.');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to initialize GitHub OAuth.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#0B0F14',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#141B23',
          border: '1px solid #2A3643',
          borderRadius: '16px',
          padding: '40px',
          textAlign: 'center',
        }}
      >
        <img
          src="/logo.png"
          alt="NexDeploy"
          style={{
            height: '44px',
            width: 'auto',
            objectFit: 'contain',
            margin: '0 auto 20px',
            display: 'block',
          }}
        />
        <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#E8EEF5', marginBottom: '8px' }}>
          Welcome to NexDeploy
        </h2>
        <p style={{ color: '#93A4B7', fontSize: '14px', marginBottom: '32px' }}>
          Sign in with your GitHub account to manage and deploy your repositories.
        </p>

        {error && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'rgba(255, 107, 107, 0.12)',
              border: '1px solid #FF6B6B',
              borderRadius: '8px',
              padding: '12px',
              color: '#FF6B6B',
              fontSize: '13px',
              marginBottom: '20px',
              textAlign: 'left',
            }}
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <Button
          size="lg"
          variant="primary"
          onClick={handleGitHubLogin}
          disabled={loading}
          style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
        >
          <Github size={20} />
          {loading ? 'Redirecting to GitHub...' : 'Continue with GitHub'}
        </Button>
      </div>
    </div>
  );
};

export default Login;
