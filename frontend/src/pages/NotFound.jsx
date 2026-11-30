import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/common/Button';

const NotFound = () => {
  return (
    <div
      style={{
        minHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: '72px', fontWeight: '800', color: '#21D4C2', marginBottom: '8px' }}>404</h1>
      <h2 style={{ fontSize: '22px', fontWeight: '600', color: '#E8EEF5', marginBottom: '12px' }}>Page Not Found</h2>
      <p style={{ color: '#93A4B7', fontSize: '14px', maxWidth: '400px', marginBottom: '24px' }}>
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/dashboard">
        <Button variant="primary">Return to Dashboard</Button>
      </Link>
    </div>
  );
};

export default NotFound;
