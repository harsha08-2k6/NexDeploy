import React, { useState } from 'react';
import { useDeployments } from '../hooks/useDeployments';
import DeploymentCard from '../components/deployments/DeploymentCard';
import { Skeleton } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import { Rocket, Search } from 'lucide-react';

const Deployments = () => {
  const { deployments, loading } = useDeployments();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <Skeleton width="220px" height="28px" />
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} height="76px" style={{ borderRadius: '10px' }} />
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
      !(d.commit_message || '').toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#E8EEF5', letterSpacing: '-0.02em' }}>Deployments</h2>
        <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
          Comprehensive build logs and active container deployment pipelines.
        </p>
      </div>

      {/* Search & Status Filter */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} color="#647588" style={{ position: 'absolute', left: '12px', top: '14px' }} />
          <input
            type="text"
            placeholder="Search by ID, commit hash, or message..."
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
          {['ALL', 'SUCCESS', 'DEPLOYING', 'QUEUED', 'FAILED'].map((st) => (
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.map((d) => (
            <DeploymentCard key={d.id} deployment={d} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Deployments;
