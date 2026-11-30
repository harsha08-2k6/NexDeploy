import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FolderGit2, Rocket, Activity, Settings, X } from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const links = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/projects', label: 'Projects', icon: FolderGit2 },
    { to: '/deployments', label: 'Deployments', icon: Rocket },
    { to: '/monitoring', label: 'Monitoring', icon: Activity },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      <div
        className={`zc-sidebar-backdrop ${isOpen ? 'zc-sidebar-open' : ''}`}
        onClick={onClose}
      />
      <aside
        className={`zc-sidebar ${isOpen ? 'zc-sidebar-open' : ''}`}
        style={{
          width: '240px',
          backgroundColor: '#141B23',
          borderRight: '1px solid #202B36',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          flexShrink: 0,
        }}
      >
        <div style={{ padding: '0 12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src="/logo.png"
              alt="NexDeploy"
              style={{ height: '22px', width: 'auto', objectFit: 'contain' }}
            />
            <span style={{ fontWeight: '700', fontSize: '16px', letterSpacing: '-0.02em', color: '#E8EEF5' }}>
              NexDeploy
            </span>
          </div>
          <button
            className="zc-mobile-menu-btn"
            onClick={onClose}
            aria-label="Close navigation"
            style={{ background: 'none', border: 'none', color: '#93A4B7', cursor: 'pointer', padding: '4px' }}
          >
            <X size={18} />
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={onClose}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: isActive ? '600' : '500',
                  color: isActive ? '#E8EEF5' : '#93A4B7',
                  backgroundColor: isActive ? '#153B3A' : 'transparent',
                  border: isActive ? '1px solid rgba(33, 212, 194, 0.35)' : '1px solid transparent',
                  transition: 'all 0.15s ease',
                })}
              >
                {({ isActive }) => (
                  <>
                    <Icon size={18} color={isActive ? '#21D4C2' : '#93A4B7'} />
                    <span>{link.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
