import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { CardSkeleton } from '../components/common/Skeleton';
import { Activity, Server, ShieldCheck, CheckCircle2 } from 'lucide-react';

const Monitoring = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMonitoring = async () => {
      try {
        const res = await api.get('/monitoring/overview');
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMonitoring();
    const interval = setInterval(fetchMonitoring, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <CardSkeleton count={4} />;

  const isConnected = data?.agent_status === 'Connected';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', color: '#E8EEF5', letterSpacing: '-0.02em' }}>
          System & Application Monitoring
        </h2>
        <p style={{ color: '#93A4B7', fontSize: '14px', marginTop: '4px' }}>
          Live local deployment agent heartbeat, active container counts, and Prometheus/Grafana integration.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Agent Status</span>
            <Server size={18} color={isConnected ? '#A3F7D5' : '#FF6B6B'} />
          </div>
          <p style={{ fontSize: '24px', fontWeight: '700', marginTop: '12px', color: isConnected ? '#A3F7D5' : '#FF6B6B' }}>
            {data?.agent_status || 'Disconnected'}
          </p>
          <span style={{ fontSize: '12px', color: '#647588' }}>
            {isConnected ? `${data.active_agents} active agent(s)` : 'No heartbeat in last 45s'}
          </span>
        </div>

        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Active Containers</span>
            <Activity size={18} color="#A3F7D5" />
          </div>
          <p style={{ fontSize: '28px', fontWeight: '700', marginTop: '12px', color: '#E8EEF5' }}>
            {data?.running_applications ?? 0}
          </p>
          <span style={{ fontSize: '12px', color: '#647588' }}>Port mapped & health checked</span>
        </div>

        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Build Success Rate</span>
            <CheckCircle2 size={18} color="#21D4C2" />
          </div>
          <p style={{ fontSize: '28px', fontWeight: '700', marginTop: '12px', color: '#E8EEF5' }}>
            {data?.build_success_rate !== null && data?.build_success_rate !== undefined ? `${data.build_success_rate}%` : '—'}
          </p>
          <span style={{ fontSize: '12px', color: '#647588' }}>
            {data?.total_deployments ? `${data.total_deployments} total builds` : 'No builds executed yet'}
          </span>
        </div>

        <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '22px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#93A4B7' }}>
            <span style={{ fontSize: '13px', fontWeight: '500' }}>Security Boundary</span>
            <ShieldCheck size={18} color="#F5B942" />
          </div>
          <p style={{ fontSize: '20px', fontWeight: '600', marginTop: '14px', color: '#A3F7D5' }}>
            Outbound Only
          </p>
          <span style={{ fontSize: '12px', color: '#647588' }}>Docker Socket Not Exposed</span>
        </div>
      </div>

      <div style={{ backgroundColor: '#141B23', border: '1px solid #2A3643', padding: '24px', borderRadius: '12px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: '#E8EEF5' }}>
          Prometheus & Grafana Integrations
        </h3>
        <p style={{ color: '#93A4B7', fontSize: '14px', lineHeight: '1.6' }}>
          Prometheus scrapes control plane targets on <code style={{ color: '#21D4C2' }}>localhost:9090</code> and Grafana dashboards are provisioned on <code style={{ color: '#21D4C2' }}>localhost:3001</code> when running via Docker Compose. All metrics displayed here reflect real PostgreSQL and agent heartbeat records.
        </p>
      </div>
    </div>
  );
};

export default Monitoring;
