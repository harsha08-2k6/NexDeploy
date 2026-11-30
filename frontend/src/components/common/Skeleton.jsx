import React from 'react';

export const Skeleton = ({ width = '100%', height = '20px', style = {} }) => (
  <div
    className="zc-skeleton"
    style={{ width, height, ...style }}
    aria-hidden="true"
  />
);

export const CardSkeleton = ({ count = 4 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        style={{
          backgroundColor: '#141B23',
          border: '1px solid #2A3643',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <Skeleton width="50%" height="14px" />
        <Skeleton width="35%" height="28px" />
        <Skeleton width="70%" height="12px" />
      </div>
    ))}
  </div>
);

export default Skeleton;
