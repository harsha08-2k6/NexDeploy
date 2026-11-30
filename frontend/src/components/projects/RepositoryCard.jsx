import React from 'react';
import { FolderGit2, Lock, Globe, GitBranch, Clock } from 'lucide-react';
import Button from '../common/Button';
import { formatDate } from '../../utils/formatDate';

const RepositoryCard = ({ repo, onSelect }) => {
  return (
    <div
      style={{
        backgroundColor: '#141B23',
        border: '1px solid #2A3643',
        borderRadius: '12px',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        flexWrap: 'wrap',
        transition: 'border-color 0.2s',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
        <div
          style={{
            padding: '10px',
            backgroundColor: '#0B0F14',
            borderRadius: '10px',
            border: '1px solid #202B36',
            flexShrink: 0,
          }}
        >
          <FolderGit2 size={20} color="#21D4C2" />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#E8EEF5' }}>{repo.name}</h4>
            {repo.private ? (
              <span title="Private repository" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#F5B942' }}>
                <Lock size={12} /> Private
              </span>
            ) : (
              <span title="Public repository" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#A3F7D5' }}>
                <Globe size={12} /> Public
              </span>
            )}
            {repo.language && (
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  backgroundColor: '#202B36',
                  color: '#78C8FF',
                  fontWeight: '500',
                }}
              >
                {repo.language}
              </span>
            )}
          </div>
          <p
            style={{
              fontSize: '13px',
              color: '#93A4B7',
              marginTop: '4px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {repo.description || 'No description provided'}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '6px', fontSize: '12px', color: '#647588' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <GitBranch size={12} /> {repo.default_branch || 'main'}
            </span>
            {repo.updated_at && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={12} /> Updated {formatDate(repo.updated_at)}
              </span>
            )}
          </div>
        </div>
      </div>

      <Button variant="primary" size="sm" onClick={() => onSelect(repo)} style={{ height: '38px', padding: '0 16px' }}>
        Connect
      </Button>
    </div>
  );
};

export default RepositoryCard;
