import React, { useState } from 'react';
import { ShieldAlert, Award } from 'lucide-react';
import { Card } from './ui/Card.jsx';

/**
 * Interactive stacked hierarchy visualizer for 6-tier statutory legal precedence.
 * Fully keyboard-accessible so users can focus or hover any tier to inspect its scope.
 */
export const IsometricAuthorityCard = () => {
  const [activeTier, setActiveTier] = useState(null);

  const tiers = [
    { id: 1, name: 'Tier 1: Parliamentary Acts', desc: 'Supreme primary statutory legislation', dot: 'bg-amber-500' },
    { id: 2, name: 'Tier 2: Statutory Rules', desc: 'Central and state procedural rulemaking', dot: 'bg-amber-600' },
    { id: 3, name: 'Tier 3: Gazette Notifications', desc: 'Official ministerial orders and circulars', dot: 'bg-amber-700' },
    { id: 4, name: 'Tier 4: Practice Guidelines', desc: 'Regulatory and departmental practice codes', dot: 'bg-slate-500' }
  ];

  return (
    <Card className="relative p-6 flex flex-col justify-between overflow-hidden border-amber-500/30 min-h-[410px]">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Award className="w-3.5 h-3.5 text-[var(--status-warning)]" aria-hidden="true" />
          <span className="text-[11px] font-mono uppercase tracking-widest font-semibold text-[var(--status-warning)]">
            Statutory Hierarchy
          </span>
        </div>
        <h3 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
          6-Tier Legal Precedence
        </h3>
      </div>

      {/* Interactive Tier Stack */}
      <div className="my-auto py-4 space-y-4">
        <div className="space-y-2 p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]">
          {tiers.map((t, idx) => {
            const isActive = activeTier === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onMouseEnter={() => setActiveTier(t.id)}
                onMouseLeave={() => setActiveTier(null)}
                onFocus={() => setActiveTier(t.id)}
                onBlur={() => setActiveTier(null)}
                className={`w-full text-left p-2 rounded-md border transition-all duration-150 cursor-pointer flex items-center justify-between gap-2 ${
                  isActive
                    ? 'border-amber-500 bg-[var(--status-warning-bg)] translate-x-1 shadow-2xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${t.dot}`} aria-hidden="true" />
                  <span className="text-xs font-mono font-medium text-[var(--text-primary)] truncate">
                    {t.name}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--status-warning)] font-semibold shrink-0">
                  #{idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-center space-y-1">
          <div className="flex items-baseline justify-center gap-1.5">
            <span className="text-4xl sm:text-5xl font-mono font-extrabold tracking-tight text-[var(--text-primary)]">
              6
            </span>
            <span className="text-lg font-bold font-mono text-[var(--status-warning)]">Tiers</span>
          </div>
          <p className="text-xs text-[var(--text-muted)] min-h-[1rem]">
            {activeTier
              ? tiers.find((t) => t.id === activeTier)?.desc
              : 'Deterministic priority resolution engine'}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
        <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
          <ShieldAlert className="w-3.5 h-3.5 text-[var(--status-warning)]" aria-hidden="true" />
          <span>Conflict Detection Active</span>
        </span>
        <span className="text-[var(--status-warning)] font-semibold">Auto-Ranked</span>
      </div>
    </Card>
  );
};
