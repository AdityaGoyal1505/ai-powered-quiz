import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur),
    info: (msg, dur) => addToast(msg, 'info', dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div style={styles.container}>
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              ...styles.toast,
              ...(t.type === 'success' ? styles.toastSuccess : {}),
              ...(t.type === 'error' ? styles.toastError : {}),
              ...(t.type === 'info' ? styles.toastInfo : {}),
            }}
            role="alert"
          >
            <div style={styles.icon}>
              {t.type === 'success' && <CheckCircle2 size={18} color="var(--success)" />}
              {t.type === 'error' && <AlertCircle size={18} color="var(--error)" />}
              {t.type === 'info' && <Info size={18} color="var(--accent)" />}
            </div>
            <span style={styles.message}>{t.message}</span>
            <button
              onClick={() => removeToast(t.id)}
              style={styles.closeBtn}
              aria-label="Close notification"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

const styles = {
  container: {
    position: 'fixed',
    bottom: '1.5rem',
    right: '1.5rem',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    maxWidth: '400px',
    width: 'calc(100% - 3rem)',
    pointerEvents: 'none',
  },
  toast: {
    pointerEvents: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    backgroundColor: 'var(--bg-elevated)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow-md)',
    color: 'var(--text-primary)',
    fontSize: 'var(--font-size-sm)',
    lineHeight: '1.4',
    animation: 'fadeIn 0.2s ease-out',
  },
  toastSuccess: {
    borderColor: 'var(--success-border)',
    backgroundColor: '#16221A',
  },
  toastError: {
    borderColor: 'var(--error-border)',
    backgroundColor: '#261818',
  },
  toastInfo: {
    borderColor: 'var(--border-focus)',
    backgroundColor: 'var(--bg-elevated)',
  },
  icon: {
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
  },
  message: {
    flex: 1,
    wordBreak: 'break-word',
  },
  closeBtn: {
    padding: '0.2rem',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 'var(--radius-sm)',
    transition: 'color var(--transition-fast)',
  },
};
