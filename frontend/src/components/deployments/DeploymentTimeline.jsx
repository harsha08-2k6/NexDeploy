import React from 'react';
import { CheckCircle2, Circle, Loader2, AlertCircle } from 'lucide-react';

const STAGES = [
  { id: 'QUEUED', label: 'Queued', desc: 'Job queued in control plane' },
  { id: 'BUILDING', label: 'Building', desc: 'Framework build & Dockerfile' },
  { id: 'PUBLISHING', label: 'Image Published', desc: 'Pushed to GHCR registry' },
  { id: 'DEPLOYING', label: 'Container Started', desc: 'Mapped port on Docker Desktop' },
  { id: 'HEALTH_CHECK', label: 'Health Check Passed', desc: 'HTTP probe returning 200' },
];

const DeploymentTimeline = ({ currentStatus }) => {
  const getStageIndex = (status) => {
    switch (status?.toUpperCase()) {
      case 'QUEUED':
      case 'RETRYING':
        return 0;
      case 'CLONING':
      case 'DETECTING':
      case 'BUILDING':
        return 1;
      case 'PUBLISHING':
        return 2;
      case 'DEPLOYING':
        return 3;
      case 'HEALTH_CHECK':
        return 4;
      case 'SUCCESS':
      case 'RUNNING':
        return 5;
      case 'FAILED':
      case 'CANCELLED':
        return -1;
      default:
        return 0;
    }
  };

  const currentIndex = getStageIndex(currentStatus);
  const isFailed = currentStatus === 'FAILED' || currentStatus === 'CANCELLED';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '12px' }}>
      {STAGES.map((stage, idx) => {
        const isCompleted = !isFailed && currentIndex > idx;
        const isCurrent = !isFailed && currentIndex === idx;
        const isStageFailed = isFailed && idx === 3;

        return (
          <div
            key={stage.id}
            style={{
              backgroundColor: isCurrent ? 'var(--accent-soft)' : 'var(--bg-primary)',
              border: `1px solid ${
                isCompleted
                  ? 'rgba(163, 247, 213, 0.35)'
                  : isCurrent
                  ? 'rgba(33, 212, 194, 0.5)'
                  : isStageFailed
                  ? 'rgba(255, 107, 107, 0.4)'
                  : 'var(--border-subtle)'
              }`,
              borderRadius: 'var(--radius-md)',
              padding: '14px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              transition: 'all var(--transition-fast)',
            }}
          >
            <div style={{ marginTop: '2px', flexShrink: 0 }}>
              {isCompleted ? (
                <CheckCircle2 size={18} color="#A3F7D5" />
              ) : isCurrent ? (
                <Loader2 size={18} color="#21D4C2" style={{ animation: 'spin 1.2s linear infinite' }} />
              ) : isStageFailed ? (
                <AlertCircle size={18} color="#FF6B6B" />
              ) : (
                <Circle size={18} color="#647588" />
              )}
            </div>
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: '600', color: isCurrent || isCompleted ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                {idx + 1}. {stage.label}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                {stage.desc}
              </div>
            </div>
          </div>
        );
      })}
      <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default DeploymentTimeline;
