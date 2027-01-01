import React from 'react';

/** Progress of the current question: a short list whose dots fill in as each stage finishes. */
export const AgentTrace = ({ steps, activeStepIndex, isRunning }) => (
  <ol aria-label="How your question is processed" className="space-y-4">
    {steps.map((step, idx) => {
      const isDone = idx < activeStepIndex;
      const isCurrent = idx === activeStepIndex && isRunning;
      return (
        <li key={step.title} aria-current={isCurrent ? 'step' : undefined} className={`flex gap-3.5 transition-opacity duration-500 ${isDone || isCurrent ? '' : 'opacity-50'}`}>
          <span
            aria-hidden="true"
            className={`mt-[.45rem] w-2.5 h-2.5 rounded-full border shrink-0 transition-colors duration-500 ${
              isDone ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)]' : isCurrent ? 'border-[var(--tape)] bg-[var(--tape)] skeleton-pulse' : 'border-[var(--border-strong)]'
            }`}
          />
          <span className="min-w-0">
            <span className="block text-sm font-medium">{step.title}{isDone && <span className="sr-only"> (done)</span>}</span>
            <span className="block text-sm text-[var(--text-muted)]">{step.detail}</span>
          </span>
        </li>
      );
    })}
  </ol>
);
