import React from 'react';
import { useAuth } from '../context/AuthContext';

const Settings = () => {
  const { user } = useAuth();

  return (
    <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#E8EEF5' }}>Platform Settings</h2>
        <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
          Manage your account profile and deployment agent configurations.
        </p>
      </div>

      <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>GitHub Account</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {user?.avatar_url && (
            <img src={user.avatar_url} alt="avatar" style={{ width: '48px', height: '48px', borderRadius: '50%', border: '1px solid #2A3643' }} />
          )}
          <div>
            <p style={{ fontWeight: '600', color: '#E8EEF5' }}>{user?.username}</p>
            <p style={{ fontSize: '13px', color: '#93A4B7' }}>{user?.email || 'No public email'}</p>
          </div>
        </div>
      </div>

      <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>Agent Pairing Secret</h3>
        <p style={{ fontSize: '13px', color: '#93A4B7' }}>
          Deployment agents authenticate using outbound requests. Keep your pairing secret secure in your local Windows environment.
        </p>
        <input
          type="password"
          readOnly
          value="••••••••••••••••••••••••••••••••"
          style={{
            padding: '10px 14px',
            backgroundColor: '#0B0F14',
            border: '1px solid #2A3643',
            borderRadius: '8px',
            color: '#93A4B7',
          }}
        />
      </div>
    </div>
  );
};

export default Settings;
