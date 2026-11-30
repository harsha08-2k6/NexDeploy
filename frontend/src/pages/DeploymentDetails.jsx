import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { deploymentService } from '../services/deploymentService';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/common/StatusBadge';
import CopyButton from '../components/common/CopyButton';
import DeploymentTimeline from '../components/deployments/DeploymentTimeline';
import DeploymentLogs from '../components/deployments/DeploymentLogs';
import Button from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import { RotateCcw, Undo2, ArrowLeft, ExternalLink, GitCommit } from 'lucide-react';

const DeploymentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [deployment, setDeployment] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [disconnected, setDisconnected] = useState(false);

  const fetchDetails = async () => {
    try {
      const [depData, logsData] = await Promise.all([
        deploymentService.getDeployment(id),
        deploymentService.getLogs(id),
      ]);
      setDeployment(depData);
      setLogs(logsData);
      setDisconnected(false);
    } catch (err) {
      setDisconnected(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
    const interval = setInterval(fetchDetails, 3000);
    return () => clearInterval(interval);
  }, [id]);

  const handleRestart = async () => {
    try {
      await deploymentService.restart(id);
      toast.success('Restart job queued.');
      fetchDetails();
    } catch {
      toast.error('Failed to queue restart.');
    }
  };

  const handleRollback = async () => {
    try {
      const res = await deploymentService.rollback(id);
      toast.success('Rollback deployment initiated.');
      if (res?.deployment_id) {
        navigate(`/deployments/${res.deployment_id}`);
      }
    } catch {
      toast.error('Failed to trigger rollback.');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Skeleton width="140px" height="20px" />
        <Skeleton width="100%" height="120px" style={{ borderRadius: '12px' }} />
        <Skeleton width="100%" height="380px" style={{ borderRadius: '12px' }} />
      </div>
    );
  }

  if (!deployment) return <div style={{ color: '#93A4B7' }}>Deployment not found.</div>;

  const isLive = !['SUCCESS', 'FAILED', 'CANCELLED'].includes(deployment.status);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <button
        onClick={() => navigate('/deployments')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'none',
          border: 'none',
          color: '#93A4B7',
          cursor: 'pointer',
          fontSize: '14px',
          width: 'fit-content',
        }}
      >
        <ArrowLeft size={16} /> Back to Deployments
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#E8EEF5', fontFamily: 'var(--font-mono)' }}>
              Deployment #{deployment.id.substring(0, 8)}
            </h2>
            <StatusBadge status={deployment.status} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#93A4B7', fontSize: '13px', marginTop: '6px', flexWrap: 'wrap' }}>
            <GitCommit size={14} />
            <span style={{ fontFamily: 'var(--font-mono)' }}>{deployment.commit_hash}</span>
            <CopyButton text={deployment.commit_hash} size={12} />
            <span>•</span>
            <span>{deployment.commit_message || 'Triggered manually'}</span>
          </div>
          {deployment.docker_image && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#647588', fontSize: '12px', marginTop: '6px', fontFamily: 'var(--font-mono)' }}>
              <span>{deployment.docker_image}</span>
              <CopyButton text={deployment.docker_image} size={11} />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {deployment.deployment_url && (
            <>
              <CopyButton text={deployment.deployment_url} label="Copy URL" style={{ height: '40px' }} />
              <a href={deployment.deployment_url} target="_blank" rel="noreferrer">
                <Button variant="primary" style={{ height: '40px' }}>
                  <ExternalLink size={16} /> Visit Site
                </Button>
              </a>
            </>
          )}
          <Button variant="outline" onClick={handleRestart} style={{ height: '40px' }}>
            <RotateCcw size={16} /> Restart
          </Button>
          <Button variant="outline" onClick={handleRollback} style={{ height: '40px' }}>
            <Undo2 size={16} /> Rollback
          </Button>
        </div>
      </div>

      {/* Pipeline Visualizer */}
      <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: '#E8EEF5' }}>Pipeline Progression</h3>
        <DeploymentTimeline currentStatus={deployment.status} />
      </div>

      {/* Developer Terminal Logs */}
      <DeploymentLogs
        logs={logs}
        isLive={isLive}
        disconnected={disconnected}
        title="Deployment & Container Logs"
      />
    </div>
  );
};

export default DeploymentDetails;
