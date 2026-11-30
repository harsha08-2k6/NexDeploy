import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import ProjectCard from '../components/projects/ProjectCard';
import DeploymentCard from '../components/deployments/DeploymentCard';
import { CardSkeleton, Skeleton } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import { FolderGit2, Rocket, Activity, Plus, Server, CheckCircle2, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentProjects, setRecentProjects] = useState([]);
  const [recentDeployments, setRecentDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const [overviewRes, projectsRes, deploymentsRes] = await Promise.all([
        api.get('/monitoring/overview'),
        api.get('/projects'),
        api.get('/deployments'),
      ]);
      setStats(overviewRes.data);
      setRecentProjects(projectsRes.data.slice(0, 4));
      setRecentDeployments(deploymentsRes.data.slice(0, 5));
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(() => fetchDashboardData(true), 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Skeleton width="220px" height="28px" />
            <Skeleton width="340px" height="14px" />
          </div>
          <Skeleton width="150px" height="44px" />
        </div>
        <CardSkeleton count={4} />
        <Skeleton width="100%" height="260px" style={{ borderRadius: '14px' }} />
      </div>
    );
  }

  const isAgentConnected = stats?.agent_status === 'Connected';
  const successRateDisplay =
    stats?.build_success_rate !== null && stats?.build_success_rate !== undefined
      ? `${stats.build_success_rate}%`
      : '—';
  const chartData = stats?.deployment_activity || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#E8EEF5', letterSpacing: '-0.02em' }}>
            Infrastructure Overview
          </h2>
          <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
            Live operational telemetry from your local control plane and deployment agent.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Button variant="secondary" onClick={() => fetchDashboardData(true)} disabled={refreshing} style={{ height: '44px' }}>
            <RefreshCw size={15} /> {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Link to="/projects/new">
            <Button variant="primary" style={{ height: '44px' }}>
              <Plus size={16} /> New Deployment
            </Button>
          </Link>
        </div>
      </div>

      {/* Real Infrastructure KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Total Projects</span>
            <FolderGit2 size={18} color="#78C8FF" />
          </div>
          <p style={{ fontSize: '30px', fontWeight: '700', marginTop: '10px', color: '#E8EEF5' }}>
            {String(stats?.total_projects ?? 0).padStart(2, '0')}
          </p>
          <p style={{ fontSize: '12px', color: '#647588', marginTop: '6px' }}>Connected repositories</p>
        </div>

        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Active Deployments</span>
            <Activity size={18} color="#A3F7D5" />
          </div>
          <p style={{ fontSize: '30px', fontWeight: '700', marginTop: '10px', color: '#A3F7D5' }}>
            {String(stats?.running_applications ?? 0).padStart(2, '0')}
          </p>
          <p style={{ fontSize: '12px', color: '#647588', marginTop: '6px' }}>Running locally</p>
        </div>

        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Build Success Rate</span>
            <CheckCircle2 size={18} color="#21D4C2" />
          </div>
          <p style={{ fontSize: '30px', fontWeight: '700', marginTop: '10px', color: '#E8EEF5' }}>
            {successRateDisplay}
          </p>
          <p style={{ fontSize: '12px', color: '#647588', marginTop: '6px' }}>
            {stats?.total_deployments
              ? `${stats.successful_deployments} passed · ${stats.failed_deployments} failed`
              : 'No completed builds yet'}
          </p>
        </div>

        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Agent Status</span>
            <Server size={18} color={isAgentConnected ? '#A3F7D5' : '#FF6B6B'} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: isAgentConnected ? '#A3F7D5' : '#FF6B6B',
                display: 'inline-block',
              }}
            />
            <p style={{ fontSize: '22px', fontWeight: '700', color: isAgentConnected ? '#A3F7D5' : '#FF6B6B' }}>
              {stats?.agent_status || 'Disconnected'}
            </p>
          </div>
          <p style={{ fontSize: '12px', color: '#647588', marginTop: '8px' }}>
            {isAgentConnected
              ? `${stats.active_agents} local agent(s) online`
              : 'Start deployment-agent/agent.py'}
          </p>
        </div>
      </div>

      {/* Real 7-Day Activity Chart */}
      <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#E8EEF5' }}>Deployment Activity (Last 7 Days)</h3>
          <span style={{ fontSize: '12px', color: '#647588' }}>{stats?.total_deployments || 0} total deployments</span>
        </div>
        <div style={{ height: '220px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorDeploy" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#21D4C2" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#21D4C2" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" stroke="#647588" fontSize={12} />
              <YAxis stroke="#647588" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B0F14',
                  border: '1px solid #2A3643',
                  borderRadius: '8px',
                  color: '#E8EEF5',
                  fontSize: '12px',
                }}
              />
              <Area type="monotone" dataKey="count" stroke="#21D4C2" strokeWidth={2} fillOpacity={1} fill="url(#colorDeploy)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Projects */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#E8EEF5' }}>Active Projects</h3>
          <Link to="/projects" style={{ fontSize: '13px', color: '#21D4C2', fontWeight: '500' }}>View all projects →</Link>
        </div>
        {recentProjects.length === 0 ? (
          <EmptyState
            title="No projects configured yet"
            description="Connect a GitHub repository to auto-detect your framework, generate a Dockerfile, and deploy locally."
            actionLabel="Deploy First Project"
            onAction={() => navigate('/projects/new')}
            icon={FolderGit2}
          />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            {recentProjects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>

      {/* Recent Deployments */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#E8EEF5' }}>Recent Deployments</h3>
          <Link to="/deployments" style={{ fontSize: '13px', color: '#21D4C2', fontWeight: '500' }}>View all deployments →</Link>
        </div>
        {recentDeployments.length === 0 ? (
          <EmptyState
            title="No deployments yet"
            description="Trigger a deployment from any project to view live build stages and container logs."
            icon={Rocket}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentDeployments.map((d) => (
              <DeploymentCard key={d.id} deployment={d} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
