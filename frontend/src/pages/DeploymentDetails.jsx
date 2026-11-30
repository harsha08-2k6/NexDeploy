import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { deploymentService } from '../services/deploymentService';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/common/StatusBadge';
import CopyButton from '../components/common/CopyButton';
import DeploymentTimeline from '../components/deployments/DeploymentTimeline';
import DeploymentLogs from '../components/deployments/DeploymentLogs';
import Button from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import { formatDate } from '../utils/formatDate';
import { RotateCcw, Undo2, ArrowLeft, ExternalLink, GitCommit, AlertTriangle, ShieldCheck, Lightbulb } from 'lucide-react';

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
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Rollback is only allowed to a successful deployment.');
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
  const canRollback = deployment.status === 'SUCCESS' && !!deployment.docker_image;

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#E8EEF5', fontFamily: 'var(--font-mono)' }}>
              Deployment #{deployment.id.substring(0, 8)}
            </h2>
            <StatusBadge status={deployment.status} />
            {deployment.trigger_source && (
              <span style={{ fontSize: '11.5px', fontFamily: 'var(--font-mono)', color: '#78C8FF', backgroundColor: 'rgba(120, 200, 255, 0.1)', border: '1px solid rgba(120, 200, 255, 0.3)', padding: '2px 8px', borderRadius: '6px' }}>
                {deployment.trigger_source}
              </span>
            )}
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
          {deployment.rollback_source_id && (
            <div style={{ marginTop: '6px', fontSize: '12px', color: '#93A4B7' }}>
              Rolled back from{' '}
              <Link to={`/deployments/${deployment.rollback_source_id}`} style={{ color: '#21D4C2', fontFamily: 'var(--font-mono)' }}>
                #{deployment.rollback_source_id.substring(0, 8)}
              </Link>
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
          {canRollback && (
            <Button variant="secondary" onClick={handleRollback} style={{ height: '40px' }}>
              <Undo2 size={16} /> Rollback to This Image
            </Button>
          )}
        </div>
      </div>

      {/* Metadata Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '14px 16px', borderRadius: '10px' }}>
          <span style={{ fontSize: '11px', color: '#647588' }}>CONTAINER ID</span>
          <p style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: '#E8EEF5', marginTop: '4px' }}>
            {deployment.container_id || '—'}
          </p>
        </div>
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '14px 16px', borderRadius: '10px' }}>
          <span style={{ fontSize: '11px', color: '#647588' }}>ALLOCATED PORT</span>
          <p style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: '#E8EEF5', marginTop: '4px' }}>
            {deployment.allocated_port || '—'}
          </p>
        </div>
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '14px 16px', borderRadius: '10px' }}>
          <span style={{ fontSize: '11px', color: '#647588' }}>HEALTH CHECK</span>
          <p style={{ fontSize: '14px', fontWeight: '600', color: deployment.health_check_result === 'PASSED' ? '#A3F7D5' : '#93A4B7', marginTop: '4px' }}>
            {deployment.health_check_result || '—'}
          </p>
        </div>
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '14px 16px', borderRadius: '10px' }}>
          <span style={{ fontSize: '11px', color: '#647588' }}>TRIVY IMAGE SCAN</span>
          <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={14} color="#21D4C2" />
            <span style={{ fontSize: '13px', fontWeight: '600', color: '#E8EEF5' }}>
              {deployment.vulnerability_status || 'NOT_SCANNED'}
            </span>
          </div>
        </div>
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '14px 16px', borderRadius: '10px' }}>
          <span style={{ fontSize: '11px', color: '#647588' }}>STARTED</span>
          <p style={{ fontSize: '13px', color: '#93A4B7', marginTop: '4px' }}>
            {formatDate(deployment.started_at || deployment.created_at)}
          </p>
        </div>
      </div>

      {/* Failure Diagnostics Panel */}
      {deployment.status === 'FAILED' && (deployment.failure_category || deployment.failure_message) && (
        <div
          style={{
            backgroundColor: 'rgba(255, 107, 107, 0.08)',
            border: '1px solid rgba(255, 107, 107, 0.35)',
            borderRadius: '12px',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={18} color="#FF6B6B" />
              <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#FF6B6B' }}>
                Failure Diagnostics · {deployment.failure_stage || 'DEPLOYMENT'}
              </h3>
            </div>
            {deployment.failure_category && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#FF6B6B', backgroundColor: 'rgba(255, 107, 107, 0.14)', padding: '3px 9px', borderRadius: '6px' }}>
                {deployment.failure_category}
              </span>
            )}
          </div>

          {deployment.failure_message && (
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#E8EEF5', backgroundColor: '#0B0F14', padding: '10px 12px', borderRadius: '8px', border: '1px solid #2A3643' }}>
              {deployment.failure_message}
            </p>
          )}

          {deployment.suggested_fix && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: '#A3F7D5', fontSize: '13.5px', lineHeight: '1.55' }}>
              <Lightbulb size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span><strong>Suggested fix:</strong> {deployment.suggested_fix}</span>
            </div>
          )}
        </div>
      )}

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
