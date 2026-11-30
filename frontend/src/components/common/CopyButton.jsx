import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

const CopyButton = ({ text, label, size = 14, style = {} }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard failures
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied!' : `Copy ${label || 'to clipboard'}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: label ? '4px 10px' : '4px',
        borderRadius: '6px',
        border: '1px solid #2A3643',
        backgroundColor: copied ? '#153B3A' : '#0B0F14',
        color: copied ? '#A3F7D5' : '#93A4B7',
        fontSize: '12px',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        ...style,
      }}
    >
      {copied ? <Check size={size} color="#A3F7D5" /> : <Copy size={size} />}
      {label && <span>{copied ? 'Copied' : label}</span>}
    </button>
  );
};

export default CopyButton;
