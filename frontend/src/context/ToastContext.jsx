import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  }, [removeToast]);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 5500),
    warning: (msg) => addToast(msg, 'warning'),
    info: (msg) => addToast(msg, 'info'),
  };

  const stylesByType = {
    success: { border: 'rgba(163, 247, 213, 0.4)', icon: CheckCircle2, color: '#A3F7D5' },
    error: { border: 'rgba(255, 107, 107, 0.45)', icon: AlertCircle, color: '#FF6B6B' },
    warning: { border: 'rgba(245, 185, 66, 0.45)', icon: AlertTriangle, color: '#F5B942' },
    info: { border: 'rgba(120, 200, 255, 0.4)', icon: Info, color: '#78C8FF' },
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 2000,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          maxWidth: '380px',
        }}
      >
        {toasts.map((t) => {
          const cfg = stylesByType[t.type] || stylesByType.info;
          const Icon = cfg.icon;
          return (
            <div
              key={t.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                backgroundColor: '#141B23',
                border: `1px solid ${cfg.border}`,
                borderRadius: '10px',
                padding: '12px 16px',
                color: '#E8EEF5',
                fontSize: '13px',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
              }}
            >
              <Icon size={18} color={cfg.color} style={{ flexShrink: 0 }} />
              <span style={{ flex: 1, lineHeight: '1.4' }}>{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                style={{ background: 'none', border: 'none', color: '#647588', cursor: 'pointer', display: 'flex' }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
