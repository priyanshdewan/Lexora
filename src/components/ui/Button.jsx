import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-contrast)] border border-transparent',
  secondary:
    'bg-transparent hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]',
  outline:
    'bg-transparent hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]',
  ghost:
    'bg-transparent hover:bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent',
  danger:
    'bg-[var(--status-danger)] text-[var(--bg-surface)] border border-transparent'
};

const SIZE_CLASSES = {
  sm: 'min-h-10 px-3.5 py-2 text-sm gap-2',
  md: 'min-h-11 px-4 py-2.5 text-sm gap-2',
  lg: 'min-h-12 px-6 py-3 text-base gap-2'
};

/**
 * Accessible, tokenized Button primitive supporting hover, focus, active, disabled, and loading states.
 */
export const Button = React.forwardRef(({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  type = 'button',
  className = '',
  ...props
}, ref) => {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,color,transform,opacity] duration-200 select-none cursor-pointer active:scale-[.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      {children && <span className="inline-flex items-center gap-2">{children}</span>}
    </button>
  );
});

Button.displayName = 'Button';
