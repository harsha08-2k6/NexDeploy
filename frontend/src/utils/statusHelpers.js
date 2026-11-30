export const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case 'SUCCESS':
    case 'RUNNING':
    case 'READY':
      return { bg: 'rgba(163, 247, 213, 0.12)', text: '#A3F7D5', border: 'rgba(163, 247, 213, 0.35)' };
    case 'FAILED':
    case 'CANCELLED':
      return { bg: 'rgba(255, 107, 107, 0.12)', text: '#FF6B6B', border: 'rgba(255, 107, 107, 0.35)' };
    case 'DEPLOYING':
    case 'BUILDING':
    case 'CLONING':
    case 'DETECTING':
    case 'PUBLISHING':
    case 'HEALTH_CHECK':
      return { bg: 'rgba(245, 185, 66, 0.12)', text: '#F5B942', border: 'rgba(245, 185, 66, 0.35)' };
    case 'QUEUED':
    case 'PENDING':
    default:
      return { bg: 'rgba(120, 200, 255, 0.12)', text: '#78C8FF', border: 'rgba(120, 200, 255, 0.35)' };
  }
};
