import React, { useId } from 'react';

const baseFieldClasses =
  'w-full rounded-lg border bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-55 disabled:cursor-not-allowed';

/**
 * Accessible text/number/password input with label, helper text, and inline error state.
 */
export const Input = React.forwardRef(({
  label,
  hint,
  error,
  id,
  required,
  className = '',
  containerClassName = '',
  ...props
}, ref) => {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [errorId, !error && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-[var(--text-secondary)]"
        >
          {label}
          {required && <span className="text-[var(--status-danger)] ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={fieldId}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`${baseFieldClasses} px-3.5 py-2.5 text-base min-h-11 ${
          error
            ? 'border-[var(--status-danger)] focus-visible:ring-[var(--status-danger)]'
            : 'border-[var(--border-strong)] hover:border-[var(--text-muted)]'
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[var(--status-danger)] font-medium">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

/**
 * Accessible multi-line textarea with label, hint, and inline validation feedback.
 */
export const Textarea = React.forwardRef(({
  label,
  hint,
  error,
  id,
  required,
  className = '',
  containerClassName = '',
  ...props
}, ref) => {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [errorId, !error && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-[var(--text-secondary)]"
        >
          {label}
          {required && <span className="text-[var(--status-danger)] ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={`${baseFieldClasses} px-4 py-3 text-base leading-relaxed ${
          error
            ? 'border-[var(--status-danger)] focus-visible:ring-[var(--status-danger)]'
            : 'border-[var(--border-strong)] hover:border-[var(--text-muted)]'
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[var(--status-danger)] font-medium">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';

/**
 * Accessible select control matching design system tokens.
 */
export const Select = React.forwardRef(({
  label,
  error,
  id,
  required,
  className = '',
  containerClassName = '',
  children,
  ...props
}, ref) => {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-[var(--text-secondary)]"
        >
          {label}
          {required && <span className="text-[var(--status-danger)] ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={fieldId}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={`${baseFieldClasses} px-3.5 py-2.5 text-base min-h-11 ${
          error
            ? 'border-[var(--status-danger)] focus-visible:ring-[var(--status-danger)]'
            : 'border-[var(--border-strong)] hover:border-[var(--text-muted)]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${fieldId}-error`} role="alert" className="text-xs text-[var(--status-danger)] font-medium">
          {error}
        </p>
      )}
    </div>
  );
});

Select.displayName = 'Select';
