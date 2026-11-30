import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDeployments } from '../hooks/useDeployments';
import { deploymentService } from '../services/deploymentService';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/common/StatusBadge';
import CopyButton from '../components/common/CopyButton';
import Button from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import { formatDate } from '../utils/formatDate';
import { Rocket, Search, Undo2 } from 'lucide-react';

const Deployments = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { deployments, loading, refetch } = useDeployments();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const handleRollback = async (deploymentId) => {
    try {
      const res = await deploymentService.rollback(deploymentId);
      toast.success('Rollback deployment queued.');
      if (res?.deployment_id) {
        navigate(`/deployments/${res.deployment_id}`);
      } else {
        refetch();
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Rollback failed.');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <Skeleton width="220px" height="28px" />
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} height="64px" style={{ borderRadius: '10px' }} />
        ))}
      </div>
    );
  }

  const filtered = deployments.filter((d) => {
    if (statusFilter !== 'ALL' && d.status?.toUpperCase() !== statusFilter) return false;
    if (
      search &&
      !d.id.toLowerCase().includes(search.toLowerCase()) &&
      !(d.commit_hash || '').toLowerCase().includes(search.toLowerCase()) &&
      !(d.commit_message || '').toLowerCase().includes(search.toLowerCase()) &&
      !(d.failure_category || '').toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#E8EEF5', letterSpacing: '-0.02em' }}>
          Deployment History
        </h2>
        <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
          Audit all builds, container deployments, failure diagnostics, and eligible rollbacks.
        </p>
      </div>

      {/* Search & Status Filter */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ position: 'relative', width: '320px', maxWidth: '100%' }}>
          <Search size={16} color="#647588" style={{ position: 'absolute', left: '12px', top: '14px' }} />
          <input
            type="text"
            placeholder="Search ID, commit SHA, message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              height: '44px',
              padding: '0 14px 0 38px',
              backgroundColor: '#141B23',
              border: '1px solid #2A3643',
              borderRadius: '8px',
              color: '#E8EEF5',
              fontSize: '14px',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {['ALL', 'SUCCESS', 'DEPLOYING', 'RETRYING', 'QUEUED', 'FAILED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                height: '38px',
                padding: '0 12px',
                borderRadius: '8px',
                border: `1px solid ${statusFilter === st ? 'rgba(33, 212, 194, 0.45)' : '#2A3643'}`,
                backgroundColor: statusFilter === st ? '#153B3A' : '#141B23',
                color: statusFilter === st ? '#21D4C2' : '#93A4B7',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No deployments found"
          description="Create and deploy a project or adjust your status filter."
          icon={Rocket}
        />
      ) : (
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', borderRadius: '12px', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #202B36', textAlign: 'left', color: '#647588', fontSize: '11.5px' }}>
                  <th style={{ padding: '14px 16px' }}>DEPLOYMENT</th>
                  <th style={{ padding: '14px 16px' }}>STATUS</th>
                  <th style={{ padding: '14px 16px' }}>TRIGGER</th>
                  <th style={{ padding: '14px 16px' }}>COMMIT</th>
                  <th style={{ padding: '14px 16px' }}>PORT</th>
                  <th style={{ padding: '14px 16px' }}>CREATED</th>
                  <th style={{ padding: '14px 16px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((dep) => (
                  <tr key={dep.id} style={{ borderBottom: '1px solid #202B36', color: '#E8EEF5' }}>
                    <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono)' }}>
                      <Link to={`/deployments/${dep.id}`} style={{ color: '#21D4C2', fontWeight: '600' }}>
                        #{dep.id.substring(0, 8)}
                      </Link>
                      <div style={{ fontSize: '12px', color: '#93A4B7', fontFamily: 'var(--font-sans)', marginTop: '2px', maxWidth: '220px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {dep.commit_message || 'Deployment'}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <StatusBadge status={dep.status} />
                      {dep.failure_category && (
                        <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: '#FF6B6B', marginTop: '4px' }}>
                          {dep.failure_category}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#93A4B7' }}>
                      {dep.trigger_source || 'MANUAL'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-mono)', color: '#93A4B7' }}>
                        <span>{dep.commit_hash?.substring(0, 7)}</span>
                        <CopyButton text={dep.commit_hash} size={11} />
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono)', color: '#93A4B7' }}>
                      {dep.allocated_port || '—'}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#647588', whiteSpace: 'nowrap' }}>
                      {formatDate(dep.created_at)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <Link to={`/deployments/${dep.id}`}>
                          <Button variant="outline" size="sm">Logs & Details</Button>
                        </Link>
                        {dep.status === 'SUCCESS' && (
                          <Button variant="secondary" size="sm" onClick={() => handleRollback(dep.id)}>
                            <Undo2 size={12} /> Rollback
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Deployments;
