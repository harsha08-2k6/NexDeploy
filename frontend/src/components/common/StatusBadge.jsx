import React from 'react';
import { CheckCircle2, AlertCircle, Clock, Loader2 } from 'lucide-react';
import { getStatusColor } from '../../utils/statusHelpers';

const StatusBadge = ({ status }) => {
  const colors = getStatusColor(status);
  const upper = (status || 'UNKNOWN').toUpperCase();

  const renderIcon = () => {
    if (['SUCCESS', 'RUNNING', 'READY', 'ACTIVE', 'PASSED'].includes(upper)) {
      return <CheckCircle2 size={12} color={colors.text} />;
    }
    if (['FAILED', 'CANCELLED', 'STOPPED', 'REVOKED', 'BLOCKED', 'TIMEOUT'].includes(upper)) {
      return <AlertCircle size={12} color={colors.text} />;
    }
    if (['BUILDING', 'DEPLOYING', 'CLONING', 'DETECTING', 'PUBLISHING', 'HEALTH_CHECK', 'RETRYING'].includes(upper)) {
      return <Loader2 size={12} color={colors.text} style={{ animation: 'spin 1.4s linear infinite' }} />;
    }
    return <Clock size={12} color={colors.text} />;
  };

  return (
    <span
      role="status"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '3px 9px',
        borderRadius: '9999px',
        fontSize: '11.5px',
        fontWeight: '600',
        backgroundColor: colors.bg,
        color: colors.text,
        border: `1px solid ${colors.border}`,
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
        whiteSpace: 'nowrap',
      }}
    >
      {renderIcon()}
      <span>{status || 'UNKNOWN'}</span>
    </span>
  );
};

export default StatusBadge;
