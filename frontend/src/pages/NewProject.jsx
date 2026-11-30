import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { githubService } from '../services/githubService';
import { projectService } from '../services/projectService';
import { deploymentService } from '../services/deploymentService';
import { useToast } from '../context/ToastContext';
import RepositoryCard from '../components/projects/RepositoryCard';
import DeploymentTimeline from '../components/deployments/DeploymentTimeline';
import DeploymentLogs from '../components/deployments/DeploymentLogs';
import StatusBadge from '../components/common/StatusBadge';
import CopyButton from '../components/common/CopyButton';
import Button from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import {
  Search,
  Sparkles,
  ArrowRight,
  Plus,
  Trash2,
  ExternalLink,
  FileCode2,
  Server,
  Rocket,
  CheckCircle2,
} from 'lucide-react';

const STEPS = [
  { num: '01', label: 'Connect repository' },
  { num: '02', label: 'Configure project' },
  { num: '03', label: 'Review deployment' },
  { num: '04', label: 'Deploy & monitor' },
];

const NewProject = () => {
  const toast = useToast();
  const [step, setStep] = useState(1);

  // Step 1: Repository selection
  const [repos, setRepos] = useState([]);
  const [repoSearch, setRepoSearch] = useState('');
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState('main');

  // Step 2: Analysis & configuration
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [projectName, setProjectName] = useState('');
  const [framework, setFramework] = useState('');
  const [buildCommand, setBuildCommand] = useState('');
  const [startCommand, setStartCommand] = useState('');
  const [outputDir, setOutputDir] = useState('dist');
  const [port, setPort] = useState(3000);
  const [healthPath, setHealthPath] = useState('/');
  const [envPairs, setEnvPairs] = useState([{ key: '', value: '' }]);

  // Step 4: Live deploy monitoring
  const [deploying, setDeploying] = useState(false);
  const [createdProject, setCreatedProject] = useState(null);
  const [deployment, setDeployment] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const fetchRepos = async () => {
      try {
        const data = await githubService.getRepositories();
        setRepos(data);
      } catch (err) {
        toast.error('Failed to load GitHub repositories. Check your GitHub OAuth session.');
      } finally {
        setLoadingRepos(false);
      }
    };
    fetchRepos();
  }, []);

  // Poll deployment status & logs in Step 4
  useEffect(() => {
    if (step !== 4 || !deployment?.id) return;

    const poll = async () => {
      try {
        const [depData, logsData] = await Promise.all([
          deploymentService.getDeployment(deployment.id),
          deploymentService.getLogs(deployment.id),
        ]);
        setDeployment(depData);
        setLogs(logsData);
      } catch {
        // ignore transient poll errors
      }
    };

    poll();
    const interval = setInterval(poll, 2500);
    return () => clearInterval(interval);
  }, [step, deployment?.id]);

  const runAnalysis = async (owner, repoName, branchName) => {
    setAnalyzing(true);
    try {
      const data = await githubService.analyzeRepository(owner, repoName, branchName);
      setAnalysis(data);
      setFramework(data.detected_framework);
      setBuildCommand(data.build_command);
      setStartCommand(data.start_command);
      setPort(data.suggested_port);
      setHealthPath(data.health_check_path || '/');
      setOutputDir(data.detected_framework === 'React + Vite' ? 'dist' : '.');
    } catch (err) {
      toast.warning('Could not auto-detect framework; defaulting to Node.js.');
      setFramework('Node.js');
      setBuildCommand('npm install');
      setStartCommand('npm start');
      setPort(3000);
      setHealthPath('/');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSelectRepo = async (repo) => {
    setSelectedRepo(repo);
    setProjectName(repo.name);
    const defaultBr = repo.default_branch || 'main';
    setSelectedBranch(defaultBr);
    setStep(2);

    try {
      const branchList = await githubService.getBranches(repo.owner.login, repo.name);
      setBranches(branchList.length ? branchList : [defaultBr]);
    } catch {
      setBranches([defaultBr]);
    }

    await runAnalysis(repo.owner.login, repo.name, defaultBr);
  };

  const handleBranchChange = async (newBranch) => {
    setSelectedBranch(newBranch);
    if (selectedRepo) {
      await runAnalysis(selectedRepo.owner.login, selectedRepo.name, newBranch);
    }
  };

  const handleEnvChange = (idx, field, val) => {
    setEnvPairs((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
  };

  const addEnvRow = () => setEnvPairs((prev) => [...prev, { key: '', value: '' }]);
  const removeEnvRow = (idx) => setEnvPairs((prev) => prev.filter((_, i) => i !== idx));

  const handleConfirmDeploy = async () => {
    const envObj = {};
    envPairs.forEach(({ key, value }) => {
      if (key.trim()) envObj[key.trim()] = value;
    });

    try {
      setDeploying(true);
      const newProj = await projectService.createProject({
        project_name: projectName,
        repository_owner: selectedRepo.owner.login,
        repository_name: selectedRepo.name,
        repository_url: selectedRepo.html_url,
        branch: selectedBranch,
        framework,
        build_command: buildCommand,
        start_command: startCommand,
        application_port: parseInt(port, 10) || 3000,
        health_check_path: healthPath || '/',
        environment_variables: envObj,
      });
      setCreatedProject(newProj);

      const deployRes = await projectService.deployProject(newProj.id);
      const depObj = await deploymentService.getDeployment(deployRes.deployment_id);
      setDeployment(depObj);
      setStep(4);
      toast.success('Deployment queued! Local agent is picking up the job.');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to queue deployment.');
    } finally {
      setDeploying(false);
    }
  };

  const filteredRepos = repos.filter(
    (r) =>
      r.name.toLowerCase().includes(repoSearch.toLowerCase()) ||
      (r.description || '').toLowerCase().includes(repoSearch.toLowerCase())
  );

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
    <div style={{ maxWidth: '920px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Page Title */}
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#E8EEF5', letterSpacing: '-0.02em' }}>
          Deploy a New Project
        </h2>
        <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
          Connect a GitHub repository, inspect auto-detected settings, and deploy to local Docker Desktop.
        </p>
      </div>

      {/* 4-Step Indicator */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
        {STEPS.map((s, idx) => {
          const stepNumber = idx + 1;
          const active = step === stepNumber;
          const done = step > stepNumber;
          return (
            <div
              key={s.num}
              style={{
                backgroundColor: active ? '#153B3A' : '#141B23',
                border: `1px solid ${active ? 'rgba(33, 212, 194, 0.5)' : done ? 'rgba(163, 247, 213, 0.35)' : '#2A3643'}`,
                borderRadius: '10px',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: active ? '#21D4C2' : done ? '#A3F7D5' : '#647588',
                }}
              >
                {s.num}
              </span>
              <span style={{ fontSize: '13px', fontWeight: active ? '600' : '500', color: active || done ? '#E8EEF5' : '#93A4B7' }}>
                {s.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* STEP 01: Connect Repository */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>Select a GitHub Repository</h3>
            <div style={{ position: 'relative', width: '280px' }}>
              <Search size={15} color="#647588" style={{ position: 'absolute', left: '12px', top: '14px' }} />
              <input
                type="text"
                placeholder="Search repositories..."
                value={repoSearch}
                onChange={(e) => setRepoSearch(e.target.value)}
                style={{ ...inputStyle, marginTop: 0, paddingLeft: '36px' }}
              />
            </div>
          </div>

          {loadingRepos ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} height="84px" style={{ borderRadius: '12px' }} />
              ))}
            </div>
          ) : filteredRepos.length === 0 ? (
            <div style={{ padding: '32px', backgroundColor: '#141B23', border: '1px solid #2A3643', borderRadius: '12px', color: '#93A4B7', textAlign: 'center' }}>
              No matching repositories found. Ensure your GitHub account has repositories and OAuth permissions are granted.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredRepos.map((repo) => (
                <RepositoryCard key={repo.id} repo={repo} onSelect={handleSelectRepo} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* STEP 02: Configure Project */}
      {step === 2 && selectedRepo && (
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#E8EEF5' }}>
                {selectedRepo.owner.login}/{selectedRepo.name}
              </h3>
              <p style={{ fontSize: '13px', color: '#93A4B7', marginTop: '2px' }}>
                Configure branch, build settings, and environment variables.
              </p>
            </div>

            {analyzing ? (
              <span style={{ fontSize: '13px', color: '#21D4C2' }}>Analyzing repository...</span>
            ) : analysis ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  backgroundColor: '#153B3A',
                  border: '1px solid rgba(33, 212, 194, 0.35)',
                  fontSize: '12px',
                  color: '#A3F7D5',
                }}
              >
                <Sparkles size={14} color="#21D4C2" />
                <span>{analysis.detected_framework} ({Math.round(analysis.confidence * 100)}% confidence)</span>
              </div>
            ) : null}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Project Name
              <input type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} style={inputStyle} />
            </label>

            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Branch
              <select value={selectedBranch} onChange={(e) => handleBranchChange(e.target.value)} style={inputStyle}>
                {branches.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>

            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Detected Framework
              <input type="text" value={framework} onChange={(e) => setFramework(e.target.value)} style={inputStyle} />
            </label>

            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Output Directory
              <input type="text" value={outputDir} onChange={(e) => setOutputDir(e.target.value)} style={inputStyle} />
            </label>

            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Build Command
              <input type="text" value={buildCommand} onChange={(e) => setBuildCommand(e.target.value)} style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }} />
            </label>

            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Start Command
              <input type="text" value={startCommand} onChange={(e) => setStartCommand(e.target.value)} style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }} />
            </label>

            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Application Port
              <input type="number" value={port} onChange={(e) => setPort(e.target.value)} style={inputStyle} />
            </label>

            <label style={{ fontSize: '13px', color: '#93A4B7', fontWeight: '500' }}>
              Health Check Path
              <input type="text" value={healthPath} onChange={(e) => setHealthPath(e.target.value)} style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }} />
            </label>
          </div>

          {/* Environment Variables */}
          <div style={{ borderTop: '1px solid #202B36', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#E8EEF5' }}>Environment Variables (Encrypted at Rest)</span>
              <Button type="button" variant="outline" size="sm" onClick={addEnvRow}>
                <Plus size={14} /> Add Variable
              </Button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {envPairs.map((pair, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="KEY (e.g. NODE_ENV)"
                    value={pair.key}
                    onChange={(e) => handleEnvChange(idx, 'key', e.target.value)}
                    style={{ ...inputStyle, marginTop: 0, fontFamily: 'var(--font-mono)', fontSize: '13px' }}
                  />
                  <input
                    type="text"
                    placeholder="VALUE"
                    value={pair.value}
                    onChange={(e) => handleEnvChange(idx, 'value', e.target.value)}
                    style={{ ...inputStyle, marginTop: 0, fontFamily: 'var(--font-mono)', fontSize: '13px' }}
                  />
                  <button
                    type="button"
                    onClick={() => removeEnvRow(idx)}
                    style={{ background: 'none', border: 'none', color: '#647588', cursor: 'pointer', padding: '8px' }}
                    title="Remove variable"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
            <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
            <Button variant="primary" onClick={() => setStep(3)} disabled={analyzing} style={{ height: '44px' }}>
              Review Deployment <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 03: Review Deployment */}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#E8EEF5' }}>Review Deployment Configuration</h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
              <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '14px', borderRadius: '10px' }}>
                <span style={{ fontSize: '11px', color: '#647588' }}>PROJECT & BRANCH</span>
                <p style={{ fontSize: '14px', fontWeight: '600', color: '#E8EEF5', marginTop: '4px' }}>
                  {projectName} · {selectedBranch}
                </p>
              </div>
              <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '14px', borderRadius: '10px' }}>
                <span style={{ fontSize: '11px', color: '#647588' }}>FRAMEWORK</span>
                <p style={{ fontSize: '14px', fontWeight: '600', color: '#21D4C2', marginTop: '4px' }}>{framework}</p>
              </div>
              <div style={{ backgroundColor: '#0B0F14', border: '1px solid #202B36', padding: '14px', borderRadius: '10px' }}>
                <span style={{ fontSize: '11px', color: '#647588' }}>DEPLOYMENT TARGET</span>
                <p style={{ fontSize: '14px', fontWeight: '600', color: '#A3F7D5', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Server size={14} /> Local Docker (Port {port})
                </p>
              </div>
            </div>

            {/* Generated Dockerfile Preview */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#E8EEF5', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <FileCode2 size={15} color="#21D4C2" />
                  {analysis?.has_dockerfile ? 'Existing Repository Dockerfile' : 'Auto-Generated Dockerfile Preview'}
                </span>
                <CopyButton text={analysis?.dockerfile_content || ''} label="Copy Dockerfile" />
              </div>
              <pre
                style={{
                  backgroundColor: '#0B0F14',
                  border: '1px solid #2A3643',
                  borderRadius: '10px',
                  padding: '16px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  color: '#E8EEF5',
                  overflowX: 'auto',
                  lineHeight: '1.6',
                }}
              >
                {analysis?.dockerfile_content || `# Auto-generated for ${framework}\nFROM node:20-alpine\nWORKDIR /app\nCOPY . .\nEXPOSE ${port}`}
              </pre>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
              <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
              <Button variant="primary" onClick={handleConfirmDeploy} disabled={deploying} style={{ height: '44px' }}>
                <Rocket size={16} /> {deploying ? 'Queueing Deployment...' : 'Deploy Now'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 04: Deploy & Monitor */}
      {step === 4 && deployment && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#E8EEF5' }}>
                    Deployment #{deployment.id.substring(0, 8)}
                  </h3>
                  <StatusBadge status={deployment.status} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', fontSize: '12px', color: '#93A4B7', fontFamily: 'var(--font-mono)' }}>
                  <span>Image: {deployment.docker_image}</span>
                  <CopyButton text={deployment.docker_image} size={12} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {deployment.deployment_url && (
                  <>
                    <CopyButton text={deployment.deployment_url} label="Copy URL" />
                    <a href={deployment.deployment_url} target="_blank" rel="noreferrer">
                      <Button variant="primary" style={{ height: '40px' }}>
                        <ExternalLink size={15} /> Visit App
                      </Button>
                    </a>
                  </>
                )}
                {createdProject && (
                  <Link to={`/projects/${createdProject.id}`}>
                    <Button variant="secondary" style={{ height: '40px' }}>
                      Open Project
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {deployment.status === 'SUCCESS' && deployment.deployment_url && (
              <div
                style={{
                  backgroundColor: 'rgba(163, 247, 213, 0.1)',
                  border: '1px solid rgba(163, 247, 213, 0.35)',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: '#A3F7D5',
                  fontSize: '13px',
                }}
              >
                <CheckCircle2 size={18} />
                <span>Container passed health check and is live at <strong>{deployment.deployment_url}</strong></span>
              </div>
            )}

            <DeploymentTimeline currentStatus={deployment.status} />
          </div>

          <DeploymentLogs
            logs={logs}
            isLive={!['SUCCESS', 'FAILED', 'CANCELLED'].includes(deployment.status)}
            title="Live Deployment Logs"
          />
        </div>
      )}
    </div>
  );
};

export default NewProject;
