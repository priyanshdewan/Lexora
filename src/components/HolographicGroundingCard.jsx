import React from 'react';
import { ShieldCheck, FileText } from 'lucide-react';
import { Card } from './ui/Card.jsx';

/**
 * Node-network visualizer for the 10-step zero-hallucination verification protocol.
 */
export const HolographicGroundingCard = () => {
  const pipelineNodes = [
    { title: 'Ingest', label: 'Facts' },
    { title: 'Retrieve', label: 'Corpus' },
    { title: 'Verify', label: 'Firewall' },
    { title: 'Synthesize', label: 'Dossier' }
  ];

  return (
    <Card className="relative p-6 flex flex-col justify-between overflow-hidden border-emerald-500/30 min-h-[410px]">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--status-success)]" aria-hidden="true" />
          <span className="text-[11px] font-mono uppercase tracking-widest font-semibold text-[var(--status-success)]">
            Grounding Protocol
          </span>
        </div>
        <h3 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
          Zero-Hallucination Framework
        </h3>
      </div>

      {/* Node Pipeline */}
      <div className="my-auto py-4 flex flex-col items-center justify-center space-y-5">
        <div className="w-full max-w-[270px] relative px-1 py-3">
          <div
            aria-hidden="true"
            className="absolute top-[1.65rem] left-6 right-6 h-0.5 bg-gradient-to-r from-emerald-500 via-cyan-500 to-emerald-500 opacity-70"
          />
          <div className="flex items-center justify-between relative z-10">
            {pipelineNodes.map((node, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-md border border-emerald-500/60 bg-[var(--bg-surface)] text-[var(--status-success)] flex items-center justify-center shadow-xs">
                  <span className="text-xs font-mono font-bold">0{i + 1}</span>
                </div>
                <span className="text-[11px] font-mono font-medium text-[var(--text-secondary)] text-center">
                  {node.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center space-y-1">
          <div className="flex items-baseline justify-center gap-1.5">
            <span className="text-4xl sm:text-5xl font-mono font-extrabold tracking-tight text-[var(--text-primary)]">
              10
            </span>
            <span className="text-lg font-bold font-mono text-[var(--status-success)]">Steps</span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Traceable section, clause, and subsection grounding
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
        <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
          <FileText className="w-3.5 h-3.5 text-[var(--status-success)]" aria-hidden="true" />
          <span>Strict Fallback Protocol</span>
        </span>
        <span className="text-[var(--status-success)] font-semibold">100% Grounded</span>
      </div>
    </Card>
  );
};
