import React from 'react';

const BuildProgress = ({ progress = 100, label = 'Processing...' }) => {
  return (
    <div style={{ width: '100%', margin: '16px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '13px', color: '#93A4B7' }}>
        <span>{label}</span>
        <span>{progress}%</span>
      </div>
      <div style={{ width: '100%', height: '8px', backgroundColor: '#0B0F14', borderRadius: '4px', overflow: 'hidden' }}>
        <div
          style={{
            width: `${progress}%`,
            height: '100%',
            backgroundColor: '#21D4C2',
            transition: 'width 0.4s ease',
          }}
        />
      </div>
    </div>
  );
};

export default BuildProgress;
