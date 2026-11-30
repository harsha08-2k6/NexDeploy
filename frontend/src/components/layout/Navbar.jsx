import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User as UserIcon, Menu } from 'lucide-react';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();

  return (
    <header
      style={{
        height: '64px',
        backgroundColor: '#141B23',
        borderBottom: '1px solid #202B36',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        gap: '16px',
      }}
    >
      <button
        className="zc-mobile-menu-btn"
        onClick={onToggleSidebar}
        aria-label="Open navigation"
        style={{
          background: 'transparent',
          border: '1px solid #2A3643',
          borderRadius: '8px',
          color: '#E8EEF5',
          cursor: 'pointer',
          padding: '6px 8px',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Menu size={18} />
      </button>

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '12px' }}>
        {user ? (
          <>
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.username}
                style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #2A3643' }}
              />
            ) : (
              <UserIcon size={20} color="#93A4B7" />
            )}
            <span style={{ fontSize: '14px', fontWeight: '500', color: '#E8EEF5' }}>{user.username}</span>
            <button
              onClick={logout}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#93A4B7',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: '6px',
              }}
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </>
        ) : null}
      </div>
    </header>
  );
};

export default Navbar;
