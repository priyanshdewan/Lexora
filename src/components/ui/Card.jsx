import React from 'react';

const BADGE_VARIANTS = {
  neutral: 'bg-[var(--bg-surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
  accent: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/70 dark:border-blue-800 dark:text-blue-300',
  success: 'bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success)]',
  warning: 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning)]',
  danger: 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger)]'
};

/**
 * Semantic status/tier badge using consistent tokens and AA contrast.
 */
export const Badge = ({ children, variant = 'neutral', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[11px] font-mono font-semibold ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral} ${className}`}
  >
    {children}
  </span>
);

/**
 * Architectural surface card with optional subtle elevation.
 */
export const Card = ({ children, className = '', elevated = false, as: Component = 'div', ...props }) => (
  <Component
    className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors ${className}`}
    style={{ boxShadow: elevated ? 'var(--shadow-elevated)' : 'var(--shadow-card)' }}
    {...props}
  >
    {children}
  </Component>
);

/**
 * Reusable skeleton block for async loading states (replaces generic spinners).
 */
export const Skeleton = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-md bg-[var(--bg-surface-subtle)] skeleton-pulse ${className}`}
  />
);

/**
 * Structured dossier loading skeleton matching the 10-section legal output layout.
 */
export const DossierSkeleton = () => (
  <div
    role="status"
    aria-label="Synthesizing procedural legal dossier"
    className="h-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5 overflow-hidden"
  >
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
      <div className="flex items-center gap-2">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-7 w-28" />
      </div>
      <Skeleton className="h-7 w-24" />
    </div>

    <div className="space-y-2">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-5/6" />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {[1, 2, 3, 4].map((n) => (
        <div
          key={n}
          className="rounded-md border border-[var(--border-subtle)] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
    </div>
    <span className="sr-only">Scanning statutory corpus and assembling 10-step dossier...</span>
  </div>
);
