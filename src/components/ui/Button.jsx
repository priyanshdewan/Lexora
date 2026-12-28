import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white border border-blue-800 dark:border-blue-500 shadow-xs',
  secondary:
    'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-2xs',
  outline:
    'bg-transparent hover:bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-strong)]',
  ghost:
    'bg-transparent hover:bg-[var(--bg-surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent',
  danger:
    'bg-red-700 hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500 text-white border border-red-800 dark:border-red-500 shadow-xs'
};

const SIZE_CLASSES = {
  sm: 'px-2.5 py-1.5 text-xs gap-1.5',
  md: 'px-3.5 py-2 text-xs gap-2',
  lg: 'px-5 py-2.5 text-sm gap-2'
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
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-md font-semibold transition-all duration-150 select-none cursor-pointer active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      {children && <span>{children}</span>}
    </button>
  );
});

Button.displayName = 'Button';
