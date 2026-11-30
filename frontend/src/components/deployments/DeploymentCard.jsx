import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatDate } from '../../utils/formatDate';
import { GitCommit, Clock, ExternalLink } from 'lucide-react';

const DeploymentCard = ({ deployment }) => {
  return (
    <div
      style={{
        backgroundColor: '#141B23',
        border: '1px solid #2A3643',
        borderRadius: '10px',
        padding: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <StatusBadge status={deployment.status} />
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#E8EEF5' }}>
              {deployment.commit_message || 'Deployment triggered'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px', fontSize: '12px', color: '#647588' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'monospace' }}>
              <GitCommit size={14} />
              {deployment.commit_hash?.substring(0, 7)}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={14} />
              {formatDate(deployment.created_at)}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {deployment.deployment_url && (
          <a
            href={deployment.deployment_url}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '13px',
              color: '#A3F7D5',
              padding: '6px 12px',
              borderRadius: '6px',
              backgroundColor: 'rgba(163, 247, 213, 0.12)',
            }}
          >
            <ExternalLink size={14} />
            Visit
          </a>
        )}
        <Link
          to={`/deployments/${deployment.id}`}
          style={{
            fontSize: '13px',
            color: '#21D4C2',
            fontWeight: '500',
            padding: '6px 12px',
            borderRadius: '6px',
            border: '1px solid #2A3643',
          }}
        >
          View Details
        </Link>
      </div>
    </div>
  );
};

export default DeploymentCard;
