import React from 'react';

/** What the server did with the current question, in its own words. */
export const AgentTrace = ({ steps, isRunning }) => (
  <ol aria-label="How your question was handled" className="space-y-3">
    {(isRunning ? ['Searching the library and checking each quote'] : steps).map((step) => (
      <li key={step} aria-current={isRunning ? 'step' : undefined} className="flex gap-3.5 text-sm">
        <span
          aria-hidden="true"
          className={`mt-[.45rem] w-2.5 h-2.5 rounded-full shrink-0 ${isRunning ? 'bg-[var(--tape)] skeleton-pulse' : 'bg-[var(--accent-primary)]'}`}
        />
        <span className="min-w-0">{step}</span>
      </li>
    ))}
  </ol>
);
