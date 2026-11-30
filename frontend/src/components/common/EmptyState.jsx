import React from 'react';
import Button from './Button';

const EmptyState = ({ title, description, actionLabel, onAction, icon: Icon }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 24px',
        border: '1px dashed #2A3643',
        borderRadius: '12px',
        textAlign: 'center',
        backgroundColor: '#141B23',
      }}
    >
      {Icon && <Icon size={40} color="#647588" style={{ marginBottom: '16px' }} />}
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#E8EEF5', marginBottom: '8px' }}>{title}</h3>
      <p style={{ color: '#93A4B7', fontSize: '14px', maxWidth: '400px', marginBottom: '24px' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="primary">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
