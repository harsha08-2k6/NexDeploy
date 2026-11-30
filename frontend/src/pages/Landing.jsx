import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowDown,
  Github,
  Terminal,
  CheckCircle2,
  Lock,
  Server,
  GitBranch,
  FolderGit2,
  Workflow,
  Package,
  Cpu,
  Container,
  Globe,
} from 'lucide-react';
import Button from '../components/common/Button';

const Landing = () => {
  const sampleLogs = [
    { time: '14:32:01', level: 'INFO', color: '#21D4C2', msg: 'Inspecting acme/web-dashboard (branch: main)' },
    { time: '14:32:03', level: 'INFO', color: '#21D4C2', msg: 'Detected React + Vite (package.json, vite.config.js)' },
    { time: '14:32:05', level: 'BUILD', color: '#78C8FF', msg: 'Generated multi-stage Dockerfile & CI workflow' },
    { time: '14:32:14', level: 'BUILD', color: '#78C8FF', msg: 'Pushed ghcr.io/acme/web-dashboard:9f4c2a1' },
    { time: '14:32:19', level: 'INFO', color: '#21D4C2', msg: 'Local agent claimed job · mapped port 3102 -> 80' },
    { time: '14:32:22', level: 'OK', color: '#A3F7D5', msg: 'Health probe HTTP 200 · http://localhost:3102' },
  ];

  const frameworks = ['React + Vite', 'Node.js', 'FastAPI', 'Django', 'Python', 'Spring Boot'];

  const architectureNodes = [
    { icon: FolderGit2, title: 'GitHub Repository', sub: 'Source & branch', active: false },
    { icon: Workflow, title: 'GitHub Actions CI/CD', sub: 'Docker Buildx', active: false },
    { icon: Package, title: 'GHCR Registry', sub: 'ghcr.io image', active: false },
    { icon: Cpu, title: 'FastAPI Control Plane', sub: 'PostgreSQL & queue', active: true },
    { icon: Server, title: 'Windows Agent', sub: 'Outbound HTTPS', active: true },
    { icon: Container, title: 'Docker Desktop', sub: 'Local container', active: false },
    { icon: Globe, title: 'Running App', sub: 'localhost:3100+', active: false },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      {/* Navbar aligned to global container */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'rgba(11, 15, 20, 0.88)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <nav
          aria-label="Primary Navigation"
          className="nd-container"
          style={{
            height: '68px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src="/logo.png"
              alt="NexDeploy"
              style={{ height: '24px', width: 'auto', objectFit: 'contain' }}
            />
            <span style={{ fontSize: '16px', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              NexDeploy
            </span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
            <a href="#workflow" className="nd-nav-link nd-hide-sm">
              Workflow
            </a>
            <a href="#architecture" className="nd-nav-link nd-hide-sm">
              Architecture
            </a>
            <Link to="/login">
              <Button variant="primary" size="sm">
                <Github size={14} /> Sign In
              </Button>
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero Section */}
        <section className="nd-hero-backdrop" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <div className="nd-container nd-hero-grid">
            {/* Left Editorial Column */}
            <div style={{ minWidth: 0 }}>
              <p
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  letterSpacing: '0.06em',
                  color: 'var(--text-secondary)',
                  marginBottom: '16px',
                }}
              >
                Self-Hosted Deployment Control Plane
              </p>

              <h1
                style={{
                  fontSize: 'clamp(30px, 3.4vw, 50px)',
                  fontWeight: '700',
                  lineHeight: '1.15',
                  letterSpacing: '-0.03em',
                  color: 'var(--text-primary)',
                  maxWidth: '580px',
                  marginBottom: '20px',
                }}
              >
                From GitHub to{' '}
                <span style={{ whiteSpace: 'nowrap' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-display-serif)',
                      fontStyle: 'italic',
                      fontWeight: '400',
                      fontSize: '1.08em',
                      lineHeight: '1',
                      verticalAlign: 'baseline',
                      letterSpacing: '-0.01em',
                      color: 'var(--accent)',
                    }}
                  >
                    Local Docker
                  </span>
                  ,
                </span>{' '}
                Automatically.
              </h1>

              <p
                style={{
                  fontSize: '16px',
                  color: 'var(--text-secondary)',
                  lineHeight: '1.65',
                  marginBottom: '28px',
                  maxWidth: '540px',
                }}
              >
                Connect a public repository, inspect the auto-detected framework and Dockerfile, publish container images via GitHub Actions to GHCR, and run them locally through an outbound-only Windows agent.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '32px' }}>
                <Link to="/login">
                  <Button variant="primary" size="lg">
                    Connect GitHub <ArrowRight size={16} />
                  </Button>
                </Link>
                <a href="#architecture">
                  <Button variant="secondary" size="lg">
                    Inspect Architecture
                  </Button>
                </a>
              </div>

              {/* Understated Supported Frameworks */}
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '20px' }}>
                <span
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    color: 'var(--text-muted)',
                    marginBottom: '10px',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  Supported runtimes
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {frameworks.map((fw) => (
                    <span
                      key={fw}
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '5px 11px',
                      }}
                    >
                      {fw}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Deployment Terminal Preview */}
            <div style={{ minWidth: 0, width: '100%' }}>
              <div
                className="nd-card"
                style={{
                  width: '100%',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-md)',
                }}
              >
                {/* Terminal Header */}
                <div
                  style={{
                    padding: '13px 20px',
                    borderBottom: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <Terminal size={14} color="#21D4C2" style={{ flexShrink: 0 }} />
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12.5px',
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      nexdeploy-agent · local-windows-1
                    </span>
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '11.5px',
                      fontWeight: '600',
                      color: 'var(--success)',
                      backgroundColor: 'var(--success-bg)',
                      border: '1px solid rgba(163, 247, 213, 0.3)',
                      padding: '2px 9px',
                      borderRadius: '9999px',
                      flexShrink: 0,
                    }}
                  >
                    <CheckCircle2 size={11} /> Connected
                  </span>
                </div>

                {/* Monospace Log Rows */}
                <div
                  style={{
                    backgroundColor: 'var(--bg-primary)',
                    padding: '22px 20px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12.5px',
                    lineHeight: '1.9',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '5px',
                  }}
                >
                  {sampleLogs.map((line, idx) => (
                    <div key={idx} className="nd-terminal-row">
                      <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{line.time}</span>
                      <span style={{ color: line.color, fontWeight: '600', whiteSpace: 'nowrap' }}>[{line.level}]</span>
                      <span style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{line.msg}</span>
                    </div>
                  ))}
                </div>

                {/* Terminal Status Bar */}
                <div
                  style={{
                    padding: '12px 20px',
                    borderTop: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>http://localhost:3102</span>
                  <span style={{ color: 'var(--success)' }}>Health: HTTP 200 OK</span>
                </div>
              </div>
              <p
                style={{
                  marginTop: '10px',
                  fontSize: '11.5px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  textAlign: 'right',
                }}
              >
                Illustrative deployment preview
              </p>
            </div>
          </div>
        </section>

        {/* Execution Pipeline Section */}
        <section
          id="workflow"
          style={{
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div className="nd-container nd-section">
            <div style={{ marginBottom: '36px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent)' }}>
                01–03 · Execution Pipeline
              </span>
              <h2 style={{ fontSize: '28px', fontWeight: '700', marginTop: '8px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                From repository push to running container
              </h2>
            </div>

            <div className="nd-cards-3">
              {[
                {
                  step: '01',
                  title: 'Repository Inspection',
                  desc: 'Reads package.json, requirements.txt, pom.xml, and build.gradle to infer framework, build commands, and container ports.',
                },
                {
                  step: '02',
                  title: 'CI Build & GHCR Push',
                  desc: 'Generates a multi-stage Dockerfile and GitHub Actions workflow that tags images by commit SHA and publishes to GHCR.',
                },
                {
                  step: '03',
                  title: 'Local Agent Deployment',
                  desc: 'Polls the FastAPI control plane over outbound HTTPS, pulls the approved image, maps an available port, and runs health probes.',
                },
              ].map((item) => (
                <article
                  key={item.step}
                  className="nd-card nd-card--interactive"
                  style={{
                    padding: '28px',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '32px',
                      height: '32px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--accent-muted)',
                      color: 'var(--accent)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      fontWeight: '700',
                      marginBottom: '18px',
                    }}
                  >
                    {item.step}
                  </div>
                  <h3 style={{ fontSize: '17px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '10px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.65' }}>
                    {item.desc}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* System Architecture Diagram + System Design Section */}
        <section id="architecture" className="nd-container nd-section" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ marginBottom: '28px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent)' }}>
              System Architecture
            </span>
            <h2 style={{ fontSize: '28px', fontWeight: '700', marginTop: '8px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Strict isolation with zero paid infrastructure
            </h2>
          </div>

          {/* Responsive Architecture Flow Diagram */}
          <div className="nd-arch-flow" role="region" aria-label="NexDeploy Architecture Flow">
            {architectureNodes.map((node, index) => {
              const Icon = node.icon;
              return (
                <React.Fragment key={node.title}>
                  <div className={`nd-arch-node ${node.active ? 'nd-arch-node--active' : ''}`}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-primary)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} color={node.active ? '#21D4C2' : '#93A4B7'} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', lineHeight: '1.35' }}>
                        {node.title}
                      </div>
                      <div style={{ fontSize: '11.5px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {node.sub}
                      </div>
                    </div>
                  </div>
                  {index < architectureNodes.length - 1 && (
                    <div className="nd-arch-connector" aria-hidden="true">
                      <ArrowRight size={15} className="nd-arch-arrow-right" />
                      <ArrowDown size={15} className="nd-arch-arrow-down" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* 3 System Design Cards */}
          <div className="nd-cards-3">
            {[
              {
                icon: Lock,
                color: '#21D4C2',
                title: 'Encrypted Environment Variables',
                desc: 'Secrets and GitHub OAuth tokens are encrypted at rest with Fernet symmetric encryption and masked by default in the dashboard.',
              },
              {
                icon: Server,
                color: '#A3F7D5',
                title: 'Outbound-Only Agent',
                desc: 'Docker Desktop stays local on Windows 11. The agent polls over outbound HTTPS using SHA-256 hashed tokens—never exposing the Docker socket.',
              },
              {
                icon: GitBranch,
                color: '#78C8FF',
                title: 'Push Webhooks & Rollback',
                desc: 'GitHub push webhooks trigger automated builds, while PostgreSQL tracks every commit SHA for one-click restart, stop, and rollback.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <article key={card.title} className="nd-card nd-card--interactive" style={{ padding: '28px' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-primary)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '18px',
                    }}
                  >
                    <Icon size={18} color={card.color} />
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '10px' }}>
                    {card.title}
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.65' }}>
                    {card.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Final Call-To-Action Section */}
        <section className="nd-container nd-section">
          <div className="nd-cta-box">
            <div style={{ maxWidth: '580px' }}>
              <h2 style={{ fontSize: 'clamp(24px, 2.5vw, 32px)', fontWeight: '700', color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: '10px' }}>
                Ready to deploy locally?
              </h2>
              <p style={{ fontSize: '15.5px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '10px' }}>
                Connect your repository and run your application on your own machine.
              </p>
              <p style={{ fontSize: '12.5px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                Self-hosted execution. No paid deployment infrastructure required.
              </p>
            </div>

            <Link to="/login">
              <Button variant="primary" size="lg">
                <Github size={16} /> Connect GitHub
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Two-row Footer aligned to global container */}
      <footer className="nd-footer">
        <div className="nd-container">
          <div className="nd-footer-top">
            <div className="nd-footer-brand">
              <div className="nd-footer-brand-row">
                <img src="/logo.png" alt="NexDeploy" style={{ height: '20px', width: 'auto', objectFit: 'contain' }} />
                <span>NexDeploy</span>
              </div>
              <p className="nd-footer-tagline">From GitHub to Local Docker, Automatically.</p>
            </div>

            <nav aria-label="Footer Navigation" className="nd-footer-nav">
              <a href="#workflow" className="nd-footer-link">Workflow</a>
              <a href="#architecture" className="nd-footer-link">Architecture</a>
              <Link to="/login" className="nd-footer-link">Sign In</Link>
            </nav>

            <span className="nd-footer-stack">
              FastAPI · PostgreSQL · React · Docker · GHCR
            </span>
          </div>

          <div className="nd-footer-bottom">
            <span>© 2026 NexDeploy. Built for developers.</span>
            <a
              href="https://sivaharshavardhanreddys-portfolio.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="nd-footer-credit"
            >
              Built by Tamalampudi Siva Harsha Vardhan Reddy
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
