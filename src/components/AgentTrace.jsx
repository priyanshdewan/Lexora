import React from 'react';
import { CheckCircle2, Loader2, Layers } from 'lucide-react';
import { Card } from './ui/Card.jsx';

export const AgentTrace = ({ steps, activeStepIndex, isRunning }) => {
  return (
    <Card className="p-4 space-y-3 bg-[var(--bg-surface-subtle)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5 gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-secondary)] font-semibold">
          <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Agent Execution Trace</span>
        </div>

        {isRunning ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--status-warning)] font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            <span>Executing...</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--status-success)] font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ready</span>
          </span>
        )}
      </div>

      <ol className="space-y-2 text-xs">
        {steps.map((step, idx) => {
          const isDone = idx < activeStepIndex;
          const isCurrent = idx === activeStepIndex && isRunning;

          return (
            <li
              key={idx}
              className={`flex items-start gap-2.5 p-2.5 rounded-md border transition-colors ${
                isCurrent
                  ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)] text-[var(--text-primary)] shadow-2xs'
                  : isDone
                  ? 'bg-[var(--bg-surface)]/70 border-[var(--border-subtle)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)]'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" aria-hidden="true" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 text-[var(--status-warning)] animate-spin" aria-hidden="true" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="block w-4 h-4 rounded-full border border-[var(--border-strong)]"
                  />
                )}
              </div>

              <div className="space-y-0.5 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-xs">{step.title}</span>
                  {step.metadata && (
                    <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                      {step.metadata}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{step.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
};
