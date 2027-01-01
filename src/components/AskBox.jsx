import React, { useId } from 'react';
import { Button } from './ui/Button.jsx';

/**
 * The one question field used on the home page and in the workspace.
 */
export const AskBox = ({ value, onChange, onSubmit, loading = false, error = '', rows = 2, label = 'Describe your situation', submitLabel = 'Get guidance', children }) => {
  const errorId = useId();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!loading) onSubmit();
      }}
    >
      <div className="lexora-ask" data-invalid={Boolean(error)}>
        <textarea
          rows={rows}
          aria-label={label}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder="What happened? Include your city and any important dates."
        />
        <div className="lexora-ask-bar">
          <span className="text-xs text-[var(--text-muted)]">{children || <span className="hidden sm:inline">Ctrl + Enter to send</span>}</span>
          <Button type="submit" loading={loading}>{loading ? 'Preparing…' : submitLabel}</Button>
        </div>
      </div>
      {error && <p id={errorId} role="alert" className="mt-2 text-sm text-[var(--status-danger)]">{error}</p>}
    </form>
  );
};
