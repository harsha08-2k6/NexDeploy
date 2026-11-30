import React from 'react';

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  style = {},
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      className={`nd-btn nd-btn--${variant} nd-btn--${size} ${className}`.trim()}
      style={style}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
