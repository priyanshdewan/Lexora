import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { animatePanelEntrance } from '../utils/motion.js';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'border-[var(--status-success-border)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
    iconColor: 'text-[var(--status-success)]'
  },
  warning: {
    icon: AlertTriangle,
    classes: 'border-[var(--status-warning-border)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
    iconColor: 'text-[var(--status-warning)]'
  },
  error: {
    icon: XCircle,
    classes: 'border-[var(--status-danger-border)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
    iconColor: 'text-[var(--status-danger)]'
  },
  info: {
    icon: Info,
    classes: 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
    iconColor: 'text-[var(--accent-primary)]'
  }
};

const ToastItem = ({ toast, onDismiss }) => {
  const itemRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const config = TOAST_STYLES[toast.variant] || TOAST_STYLES.info;
  const Icon = config.icon;

  useEffect(() => {
    if (itemRef.current) {
      const animation = animatePanelEntrance(itemRef.current, { yOffset: 10, duration: 220 });
      return () => animation?.revert();
    }
  }, []);

  useEffect(() => {
    if (paused || toast.duration <= 0) return undefined;
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [paused, toast.duration, toast.id, onDismiss]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
      ref={itemRef}
      role="status"
      className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-3.5 py-2.5 shadow-lg max-w-sm w-full ${config.classes}`}
      style={{ boxShadow: 'var(--shadow-elevated)' }}
    >
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${config.iconColor}`} aria-hidden="true" />
      <div className="flex-1 min-w-0 text-xs">
        {toast.title && <p className="font-semibold leading-snug">{toast.title}</p>}
        {toast.message && (
          <p className="text-[var(--text-secondary)] leading-relaxed mt-0.5">{toast.message}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="min-w-10 min-h-10 flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(({ title, message, variant = 'info', duration = 6000 }) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, message, variant, duration }]);


  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        data-noprint="true" className="fixed bottom-4 left-4 sm:left-auto right-4 z-[var(--z-toast)] flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {}, dismissToast: () => {} };
  }
  return ctx;
};
