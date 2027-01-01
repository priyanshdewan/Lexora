import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from './useDialogFocus.js';
import { X } from 'lucide-react';
import { animatePanelEntrance } from '../../utils/motion.js';

/**
 * Accessible modal dialog rendered via Portal into document.body so it always
 * sits above sticky headers/status bars, with bounded viewport height and internal scroll.
 */
export const Modal = ({
  isOpen,
  onClose,
  titleId,
  title,
  subtitle,
  icon: Icon,
  badge,
  maxWidthClass = 'max-w-lg',
  children
}) => {
  const panelRef = useRef(null);
  useDialogFocus(isOpen, panelRef);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;


    let animation;
    if (panelRef.current) {
      animation = animatePanelEntrance(panelRef.current, { yOffset: 10, scaleFrom: 0.98, duration: 220 });
      const firstFocusable = panelRef.current.querySelector(
        'input, select, textarea, button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      animation?.revert();

    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${maxWidthClass} max-h-[calc(100dvh-2rem)] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] overflow-hidden flex flex-col`}
        style={{ boxShadow: 'var(--shadow-elevated)' }}
      >
        {title && (
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {Icon && (
                <div className="w-9 h-9 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-600 text-white dark:bg-blue-950/80 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 id={titleId} className="text-sm sm:text-base font-bold tracking-tight truncate">
                    {title}
                  </h2>
                  {badge}
                </div>
                {subtitle && (
                  <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="overflow-y-auto flex-1">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
