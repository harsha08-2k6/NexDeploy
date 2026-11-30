import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import StatusBadge from '../components/common/StatusBadge';
import CopyButton from '../components/common/CopyButton';
import Button from '../components/common/Button';
import ConfirmModal from '../components/common/ConfirmModal';
import { formatDate } from '../utils/formatDate';
import { Server, RotateCw, ShieldOff, KeyRound } from 'lucide-react';

const Settings = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [agents, setAgents] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(true);
  const [rotatedTokenInfo, setRotatedTokenInfo] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);

  const fetchAgents = async () => {
    try {
      const res = await api.get('/agent/agents');
      setAgents(res.data);
    } catch {
      // ignore
    } finally {
      setLoadingAgents(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const handleRotate = async (agent) => {
    try {
      const res = await api.post(`/agent/agents/${agent.id}/rotate-token`);
      setRotatedTokenInfo({ agent_name: agent.agent_name, token: res.data.agent_token });
      toast.success(`Token rotated for ${agent.agent_name}. Copy it now—it will not be shown again.`);
      fetchAgents();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to rotate agent token.');
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await api.post(`/agent/agents/${revokeTarget.id}/revoke`);
      toast.warning(`Agent "${revokeTarget.agent_name}" revoked.`);
      setRevokeTarget(null);
      fetchAgents();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to revoke agent.');
    }
  };

  return (
    <div style={{ maxWidth: '880px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#E8EEF5', letterSpacing: '-0.02em' }}>
          Platform Settings
        </h2>
        <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
          Manage your GitHub identity and local deployment agent tokens.
        </p>
      </div>

      {/* Account Card */}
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

      {/* One-time Rotated Token Banner */}
      {rotatedTokenInfo && (
        <div style={{ backgroundColor: '#153B3A', border: '1px solid rgba(33, 212, 194, 0.5)', borderRadius: '12px', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#A3F7D5', fontSize: '14px', fontWeight: '600' }}>
            <KeyRound size={16} />
            <span>New token for {rotatedTokenInfo.agent_name} (shown once)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <code style={{ backgroundColor: '#0B0F14', padding: '8px 12px', borderRadius: '6px', border: '1px solid #2A3643', color: '#E8EEF5', fontSize: '12.5px', wordBreak: 'break-all', flex: 1 }}>
              {rotatedTokenInfo.token}
            </code>
            <CopyButton text={rotatedTokenInfo.token} label="Copy Token" />
          </div>
        </div>
      )}

      {/* Registered Agents Table */}
      <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Server size={18} color="#21D4C2" />
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>Registered Deployment Agents</h3>
        </div>
        <p style={{ fontSize: '13px', color: '#93A4B7' }}>
          Agent tokens are stored as SHA-256 hashes and never persisted in plaintext. Rotate or revoke compromised agents immediately.
        </p>

        {loadingAgents ? (
          <p style={{ fontSize: '13px', color: '#647588' }}>Loading agents...</p>
        ) : agents.length === 0 ? (
          <p style={{ fontSize: '13px', color: '#647588' }}>No agents registered yet. Start deployment-agent/agent.py to register.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #202B36', textAlign: 'left', color: '#647588', fontSize: '12px' }}>
                  <th style={{ padding: '10px 12px' }}>AGENT NAME</th>
                  <th style={{ padding: '10px 12px' }}>STATUS</th>
                  <th style={{ padding: '10px 12px' }}>LAST HEARTBEAT</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((ag) => (
                  <tr key={ag.id} style={{ borderBottom: '1px solid #202B36', color: '#E8EEF5' }}>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono)' }}>{ag.agent_name}</td>
                    <td style={{ padding: '12px' }}><StatusBadge status={ag.status} /></td>
                    <td style={{ padding: '12px', color: '#93A4B7' }}>{formatDate(ag.last_heartbeat)}</td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      {ag.status === 'ACTIVE' && (
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <Button variant="outline" size="sm" onClick={() => handleRotate(ag)}>
                            <RotateCw size={12} /> Rotate Token
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => setRevokeTarget(ag)}>
                            <ShieldOff size={12} /> Revoke
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirm={handleRevoke}
        title="Revoke Deployment Agent"
        message={`Revoking "${revokeTarget?.agent_name}" immediately blocks its token from polling jobs or submitting logs.`}
        confirmLabel="Revoke Agent"
        variant="danger"
      />
    </div>
  );
};

export default Settings;
