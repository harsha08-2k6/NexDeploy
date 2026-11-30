import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { projectService } from '../services/projectService';
import { deploymentService } from '../services/deploymentService';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/common/StatusBadge';
import Button from '../components/common/Button';
import CopyButton from '../components/common/CopyButton';
import ConfirmModal from '../components/common/ConfirmModal';
import { Skeleton } from '../components/common/Skeleton';
import DeploymentTimeline from '../components/deployments/DeploymentTimeline';
import DeploymentLogs from '../components/deployments/DeploymentLogs';
import { formatDate } from '../utils/formatDate';
import {
  ExternalLink,
  RotateCcw,
  Trash2,
  ArrowLeft,
  Square,
  RefreshCw,
  Eye,
  EyeOff,
  Plus,
  Undo2,
  GitBranch,
  FolderGit2,
  Terminal,
  Save,
} from 'lucide-react';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'deployments', label: 'Deployments' },
  { id: 'logs', label: 'Logs' },
  { id: 'environment', label: 'Environment' },
  { id: 'settings', label: 'Settings' },
];

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [actionLoading, setActionLoading] = useState(false);

  // Confirm modals
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmStopOpen, setConfirmStopOpen] = useState(false);

  // Logs tab
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // Environment tab
  const [envPairs, setEnvPairs] = useState([]);
  const [revealedKeys, setRevealedKeys] = useState({});
  const [savingEnv, setSavingEnv] = useState(false);

  // Settings tab
  const [settingsForm, setSettingsForm] = useState({
    project_name: '',
    branch: '',
    framework: '',
    build_command: '',
    start_command: '',
    application_port: 3000,
    health_check_path: '/',
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [containerMetrics, setContainerMetrics] = useState(null);

  const fetchProject = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await projectService.getProject(id);
      setProject(data);
      setSettingsForm({
        project_name: data.project_name || '',
        branch: data.branch || 'main',
        framework: data.framework || '',
        build_command: data.build_command || '',
        start_command: data.start_command || '',
        application_port: data.application_port || 3000,
        health_check_path: '/',
      });
    } catch (err) {
      toast.error('Failed to load project details.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEnv = async () => {
    try {
      const res = await projectService.getProjectEnv(id);
      const vars = res.environment_variables || {};
      const list = Object.entries(vars).map(([key, value]) => ({ key, value }));
      setEnvPairs(list.length ? list : [{ key: '', value: '' }]);
      setSettingsForm((prev) => ({ ...prev, health_check_path: res.health_check_path || '/' }));
    } catch {
      setEnvPairs([{ key: '', value: '' }]);
    }
  };

  const fetchLatestLogs = async (depId) => {
    if (!depId) return;
    try {
      setLogsLoading(true);
      const data = await deploymentService.getLogs(depId);
      setLogs(data);
    } catch {
      // ignore
    } finally {
      setLogsLoading(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      const res = await api.get(`/monitoring/projects/${id}`);
      setContainerMetrics(res.data);
    } catch {
      setContainerMetrics(null);
    }
  };

  useEffect(() => {
    fetchProject();
    fetchEnv();
    fetchMetrics();
  }, [id]);

  // Poll project & latest logs when active deployment is in progress or on Logs tab
  useEffect(() => {
    const latestId = project?.latest_deployment?.id || project?.deployments?.[0]?.id;
    if (!latestId) return;

    if (activeTab === 'logs') {
      fetchLatestLogs(latestId);
    }

    const isRunningJob = ['DEPLOYING', 'BUILDING', 'QUEUED', 'HEALTH_CHECK'].includes(project?.status);
    if (!isRunningJob && activeTab !== 'logs') return;

    const interval = setInterval(() => {
      fetchProject(true);
      if (activeTab === 'logs') fetchLatestLogs(latestId);
    }, 3000);

    return () => clearInterval(interval);
  }, [activeTab, project?.status, project?.latest_deployment?.id]);

  const handleRedeploy = async () => {
    try {
      setActionLoading(true);
      await projectService.deployProject(id);
      toast.success('Redeployment queued!');
      await fetchProject(true);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Redeploy failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestart = async () => {
    try {
      setActionLoading(true);
      await projectService.restartProject(id);
      toast.success('Restart job queued for local agent.');
      await fetchProject(true);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Restart failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStop = async () => {
    try {
      setActionLoading(true);
      await projectService.stopProject(id);
      toast.warning('Stop signal sent to local agent.');
      setConfirmStopOpen(false);
      await fetchProject(true);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Stop failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setActionLoading(true);
      await projectService.deleteProject(id);
      toast.success('Project deleted.');
      navigate('/projects');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Delete failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveEnv = async () => {
    const envObj = {};
    envPairs.forEach(({ key, value }) => {
      if (key.trim()) envObj[key.trim()] = value;
    });
    try {
      setSavingEnv(true);
      await projectService.updateProject(id, { environment_variables: envObj });
      toast.success('Environment variables encrypted and saved.');
      await fetchEnv();
    } catch (err) {
      toast.error('Failed to save environment variables.');
    } finally {
      setSavingEnv(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      await projectService.updateProject(id, {
        ...settingsForm,
        application_port: parseInt(settingsForm.application_port, 10) || 3000,
      });
      toast.success('Project settings updated.');
      await fetchProject(true);
    } catch (err) {
      toast.error('Failed to update settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleGenerateDockerfile = async () => {
    try {
      const data = await projectService.analyzeProject(id);
      setAnalysis(data);
      toast.info('Generated Dockerfile & GitHub Actions workflow.');
    } catch {
      toast.error('Could not analyze repository.');
    }
  };

  const handleRollback = async (deploymentId) => {
    try {
      await deploymentService.rollback(deploymentId);
      toast.success('Rollback deployment queued.');
      await fetchProject(true);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Rollback failed');
    }
  };

  const formatDuration = (start, end) => {
    if (!start || !end) return '—';
    const ms = new Date(end) - new Date(start);
    if (ms < 0) return '—';
    const sec = Math.round(ms / 1000);
    return sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Skeleton width="140px" height="20px" />
        <Skeleton width="100%" height="84px" style={{ borderRadius: '14px' }} />
        <Skeleton width="100%" height="320px" style={{ borderRadius: '14px' }} />
      </div>
    );
  }

  if (!project) return <div style={{ color: '#93A4B7' }}>Project not found.</div>;

  const latestDeployment = project.latest_deployment || project.deployments?.[0];

  const inputStyle = {
    width: '100%',
    height: '44px',
    padding: '0 14px',
    backgroundColor: '#0B0F14',
    border: '1px solid #2A3643',
    borderRadius: '8px',
    color: '#E8EEF5',
    fontSize: '14px',
    marginTop: '6px',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <button
        onClick={() => navigate('/projects')}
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
        <ArrowLeft size={16} /> Back to Projects
      </button>

      {/* Project Header */}
      <div
        style={{
          backgroundColor: '#141B23',
          border: '1px solid #2A3643',
          borderRadius: '14px',
          padding: '22px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#E8EEF5' }}>{project.project_name}</h2>
            <span style={{ color: '#647588' }}>·</span>
            <span style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>Production</span>
            <span style={{ color: '#647588' }}>·</span>
            <StatusBadge status={project.status} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '8px', fontSize: '13px', color: '#93A4B7', flexWrap: 'wrap' }}>
            <a href={project.repository_url} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#78C8FF' }}>
              <FolderGit2 size={14} /> {project.repository_owner}/{project.repository_name}
            </a>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <GitBranch size={14} color="#647588" /> {project.branch}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Terminal size={14} color="#647588" /> {project.framework}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {project.deployment_url && (
            <a href={project.deployment_url} target="_blank" rel="noreferrer">
              <Button variant="primary" style={{ height: '42px' }}>
                <ExternalLink size={15} /> Visit App
              </Button>
            </a>
          )}
          <Button variant="secondary" onClick={handleRedeploy} disabled={actionLoading} style={{ height: '42px' }}>
            <RotateCcw size={15} /> Redeploy
          </Button>
          <Button variant="outline" onClick={handleRestart} disabled={actionLoading || !latestDeployment} style={{ height: '42px' }}>
            <RefreshCw size={15} /> Restart
          </Button>
          <Button variant="outline" onClick={() => setConfirmStopOpen(true)} disabled={actionLoading} style={{ height: '42px' }}>
            <Square size={14} /> Stop
          </Button>
          <Button variant="danger" onClick={() => setConfirmDeleteOpen(true)} disabled={actionLoading} style={{ height: '42px' }}>
            <Trash2 size={15} />
          </Button>
        </div>
      </div>

      {/* Tabs Bar */}
      <div style={{ display: 'flex', gap: '6px', borderBottom: '1px solid #202B36', overflowX: 'auto' }}>
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '10px 16px',
                background: 'transparent',
                border: 'none',
                borderBottom: active ? '2px solid #21D4C2' : '2px solid transparent',
                color: active ? '#21D4C2' : '#93A4B7',
                fontSize: '14px',
                fontWeight: active ? '600' : '500',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '18px', borderRadius: '12px' }}>
              <span style={{ fontSize: '12px', color: '#647588' }}>APPLICATION URL</span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px', gap: '8px' }}>
                {project.deployment_url ? (
                  <>
                    <a href={project.deployment_url} target="_blank" rel="noreferrer" style={{ color: '#A3F7D5', fontSize: '14px', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {project.deployment_url}
                    </a>
                    <CopyButton text={project.deployment_url} size={13} />
                  </>
                ) : (
                  <span style={{ color: '#647588', fontSize: '14px' }}>Not live yet</span>
                )}
              </div>
            </div>

            <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '18px', borderRadius: '12px' }}>
              <span style={{ fontSize: '12px', color: '#647588' }}>FRAMEWORK</span>
              <p style={{ fontSize: '16px', fontWeight: '600', marginTop: '8px', color: '#E8EEF5' }}>{project.framework}</p>
            </div>

            <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '18px', borderRadius: '12px' }}>
              <span style={{ fontSize: '12px', color: '#647588' }}>EXPOSED PORT</span>
              <p style={{ fontSize: '16px', fontWeight: '600', marginTop: '8px', color: '#E8EEF5', fontFamily: 'var(--font-mono)' }}>
                {project.application_port || 3000}
              </p>
            </div>

            <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '18px', borderRadius: '12px' }}>
              <span style={{ fontSize: '12px', color: '#647588' }}>START COMMAND</span>
              <p style={{ fontSize: '13px', fontFamily: 'var(--font-mono)', color: '#21D4C2', marginTop: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {project.start_command || 'default'}
              </p>
            </div>
          </div>

          {latestDeployment && (
            <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>
                    Latest Deployment #{latestDeployment.id.substring(0, 8)}
                  </h3>
                  <StatusBadge status={latestDeployment.status} />
                </div>
                <Link to={`/deployments/${latestDeployment.id}`} style={{ fontSize: '13px', color: '#21D4C2' }}>
                  Open full deployment →
                </Link>
              </div>
              <DeploymentTimeline currentStatus={latestDeployment.status} />
            </div>
          )}

          {/* Local Container Metrics */}
          <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>Local Container Telemetry</h3>
              <button
                type="button"
                onClick={fetchMetrics}
                style={{ background: 'none', border: '1px solid #2A3643', borderRadius: '6px', color: '#93A4B7', fontSize: '12px', padding: '4px 10px', cursor: 'pointer' }}
              >
                Refresh
              </button>
            </div>

            {!containerMetrics?.metrics_available ? (
              <p style={{ fontSize: '13.5px', color: '#93A4B7' }}>
                {containerMetrics?.message || 'No local container metrics reported yet. Start the Windows deployment agent to collect live Docker stats.'}
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
                <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '12px 14px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#647588' }}>CONTAINER STATUS</span>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#A3F7D5', marginTop: '4px', textTransform: 'uppercase' }}>
                    {containerMetrics.metrics.container_status}
                  </p>
                </div>
                <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '12px 14px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#647588' }}>CPU USAGE</span>
                  <p style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: '#E8EEF5', marginTop: '4px' }}>
                    {containerMetrics.metrics.cpu_percent !== null ? `${containerMetrics.metrics.cpu_percent}%` : 'Unavailable'}
                  </p>
                </div>
                <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '12px 14px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#647588' }}>MEMORY</span>
                  <p style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: '#E8EEF5', marginTop: '4px' }}>
                    {containerMetrics.metrics.memory_usage_mb !== null
                      ? `${containerMetrics.metrics.memory_usage_mb} / ${containerMetrics.metrics.memory_limit_mb || '—'} MB`
                      : 'Unavailable'}
                  </p>
                </div>
                <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '12px 14px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#647588' }}>UPTIME</span>
                  <p style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: '#E8EEF5', marginTop: '4px' }}>
                    {containerMetrics.metrics.uptime_seconds !== null ? `${containerMetrics.metrics.uptime_seconds}s` : '—'}
                  </p>
                </div>
                <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '12px 14px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '11px', color: '#647588' }}>RESTARTS</span>
                  <p style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: '#E8EEF5', marginTop: '4px' }}>
                    {containerMetrics.metrics.restart_count}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DEPLOYMENTS TABLE */}
      {activeTab === 'deployments' && (
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', borderRadius: '12px', overflow: 'hidden' }}>
          {!project.deployments?.length ? (
            <div style={{ padding: '32px', textAlign: 'center', color: '#93A4B7' }}>
              No deployments recorded for this project yet.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #202B36', textAlign: 'left', color: '#647588', fontSize: '12px' }}>
                    <th style={{ padding: '14px 16px' }}>DEPLOYMENT</th>
                    <th style={{ padding: '14px 16px' }}>STATUS</th>
                    <th style={{ padding: '14px 16px' }}>COMMIT</th>
                    <th style={{ padding: '14px 16px' }}>MESSAGE</th>
                    <th style={{ padding: '14px 16px' }}>DURATION</th>
                    <th style={{ padding: '14px 16px' }}>CREATED</th>
                    <th style={{ padding: '14px 16px', textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {project.deployments.map((dep) => (
                    <tr key={dep.id} style={{ borderBottom: '1px solid #202B36', color: '#E8EEF5' }}>
                      <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono)', color: '#21D4C2' }}>
                        <Link to={`/deployments/${dep.id}`}>#{dep.id.substring(0, 8)}</Link>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <StatusBadge status={dep.status} />
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-mono)', color: '#93A4B7' }}>
                          <span>{dep.commit_hash?.substring(0, 7)}</span>
                          <CopyButton text={dep.commit_hash} size={11} />
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', color: '#93A4B7', maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {dep.commit_message || 'Deployment triggered'}
                      </td>
                      <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono)', color: '#93A4B7' }}>
                        {formatDuration(dep.started_at, dep.completed_at)}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#647588' }}>
                        {formatDate(dep.created_at)}
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <Link to={`/deployments/${dep.id}`}>
                            <Button variant="outline" size="sm">Logs</Button>
                          </Link>
                          {dep.status === 'SUCCESS' && (
                            <Button variant="outline" size="sm" onClick={() => handleRollback(dep.id)}>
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
          )}
        </div>
      )}

      {/* TAB 3: LIVE LOGS */}
      {activeTab === 'logs' && (
        <DeploymentLogs
          logs={logs}
          loading={logsLoading && logs.length === 0}
          isLive={latestDeployment && !['SUCCESS', 'FAILED', 'CANCELLED'].includes(latestDeployment.status)}
          title={latestDeployment ? `Logs · Deployment #${latestDeployment.id.substring(0, 8)}` : 'Project Logs'}
        />
      )}

      {/* TAB 4: ENVIRONMENT VARIABLES */}
      {activeTab === 'environment' && (
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>Environment Variables</h3>
              <p style={{ fontSize: '13px', color: '#93A4B7', marginTop: '2px' }}>
                Stored encrypted at rest and injected securely into your container at runtime.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEnvPairs((prev) => [...prev, { key: '', value: '' }])}
            >
              <Plus size={14} /> Add Variable
            </Button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {envPairs.map((pair, idx) => {
              const revealed = !!revealedKeys[idx];
              return (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto auto', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="KEY"
                    value={pair.key}
                    onChange={(e) => setEnvPairs((prev) => prev.map((it, i) => (i === idx ? { ...it, key: e.target.value } : it)))}
                    style={{ ...inputStyle, marginTop: 0, fontFamily: 'var(--font-mono)', fontSize: '13px' }}
                  />
                  <input
                    type={revealed ? 'text' : 'password'}
                    placeholder="VALUE"
                    value={pair.value}
                    onChange={(e) => setEnvPairs((prev) => prev.map((it, i) => (i === idx ? { ...it, value: e.target.value } : it)))}
                    style={{ ...inputStyle, marginTop: 0, fontFamily: 'var(--font-mono)', fontSize: '13px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setRevealedKeys((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    title={revealed ? 'Mask value' : 'Reveal value'}
                    style={{ background: '#0B0F14', border: '1px solid #2A3643', borderRadius: '8px', color: '#93A4B7', cursor: 'pointer', height: '44px', width: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                  <CopyButton text={pair.value} style={{ height: '44px', width: '44px', justifyContent: 'center' }} />
                  <button
                    type="button"
                    onClick={() => setEnvPairs((prev) => prev.filter((_, i) => i !== idx))}
                    style={{ background: 'none', border: 'none', color: '#647588', cursor: 'pointer', padding: '8px' }}
                    title="Remove"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
            <Button variant="primary" onClick={handleSaveEnv} disabled={savingEnv} style={{ height: '44px' }}>
              <Save size={15} /> {savingEnv ? 'Saving...' : 'Save Environment'}
            </Button>
          </div>
        </div>
      )}

      {/* TAB 5: SETTINGS */}
      {activeTab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <form onSubmit={handleSaveSettings} style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>Build & Container Settings</h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              <label style={{ fontSize: '13px', color: '#93A4B7' }}>
                Project Name
                <input
                  type="text"
                  value={settingsForm.project_name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, project_name: e.target.value })}
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '13px', color: '#93A4B7' }}>
                Branch
                <input
                  type="text"
                  value={settingsForm.branch}
                  onChange={(e) => setSettingsForm({ ...settingsForm, branch: e.target.value })}
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '13px', color: '#93A4B7' }}>
                Framework
                <input
                  type="text"
                  value={settingsForm.framework}
                  onChange={(e) => setSettingsForm({ ...settingsForm, framework: e.target.value })}
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '13px', color: '#93A4B7' }}>
                Application Port
                <input
                  type="number"
                  value={settingsForm.application_port}
                  onChange={(e) => setSettingsForm({ ...settingsForm, application_port: e.target.value })}
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '13px', color: '#93A4B7' }}>
                Build Command
                <input
                  type="text"
                  value={settingsForm.build_command}
                  onChange={(e) => setSettingsForm({ ...settingsForm, build_command: e.target.value })}
                  style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                />
              </label>
              <label style={{ fontSize: '13px', color: '#93A4B7' }}>
                Start Command
                <input
                  type="text"
                  value={settingsForm.start_command}
                  onChange={(e) => setSettingsForm({ ...settingsForm, start_command: e.target.value })}
                  style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                />
              </label>
              <label style={{ fontSize: '13px', color: '#93A4B7' }}>
                Health Check Path
                <input
                  type="text"
                  value={settingsForm.health_check_path}
                  onChange={(e) => setSettingsForm({ ...settingsForm, health_check_path: e.target.value })}
                  style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                />
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', flexWrap: 'wrap', gap: '12px' }}>
              <Button type="button" variant="outline" onClick={handleGenerateDockerfile}>
                Preview Dockerfile & CI Workflow
              </Button>
              <Button type="submit" variant="primary" disabled={savingSettings} style={{ height: '44px' }}>
                <Save size={15} /> {savingSettings ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </form>

          {analysis && (
            <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ fontSize: '15px', fontWeight: '600', color: '#E8EEF5' }}>Generated Dockerfile</h4>
                <CopyButton text={analysis.dockerfile_content} label="Copy Dockerfile" />
              </div>
              <pre style={{ backgroundColor: '#0B0F14', border: '1px solid #2A3643', borderRadius: '8px', padding: '14px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#E8EEF5', overflowX: 'auto' }}>
                {analysis.dockerfile_content}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmModal
        isOpen={confirmStopOpen}
        onClose={() => setConfirmStopOpen(false)}
        onConfirm={handleStop}
        title="Stop Running Application"
        message={`This will stop and remove the running container for "${project.project_name}". You can redeploy it anytime.`}
        confirmLabel="Stop Application"
        variant="outline"
        loading={actionLoading}
      />

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${project.project_name}"? All deployment history and encrypted environment variables will be permanently removed.`}
        confirmLabel="Delete Project"
        variant="danger"
        loading={actionLoading}
      />
    </div>
  );
};

export default ProjectDetails;
