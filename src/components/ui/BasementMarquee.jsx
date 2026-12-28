import React from 'react';
import { Scale, Cpu, ShieldCheck, Activity, Terminal, Database } from 'lucide-react';

/**
 * Technical telemetry ticker strip using CSS keyframes (transform3d only).
 * Automatically pauses on hover and disables motion under prefers-reduced-motion.
 */
export const BasementMarquee = () => {
  const items = [
    { label: 'DETERMINISTIC RETRIEVAL ENGINE', icon: Cpu, stat: '32MS P99' },
    { label: 'ZERO FABRICATION FIREWALL', icon: ShieldCheck, stat: '100% GROUNDED' },
    { label: 'CENTRAL ACTS & REGULATIONS', icon: Scale, stat: 'TIERS 1-6' },
    { label: 'COURT-READY PLEADING GENERATOR', icon: Terminal, stat: 'A4 EXPORT' },
    { label: 'CROSS-STATUTE CONFLICT MATRIX', icon: Activity, stat: 'S.138 / CPA / TPA' },
    { label: 'BM25 LEXICAL & TIER RANKING', icon: Database, stat: 'HYBRID RAG' }
  ];

  const renderTrack = (ariaHidden = false) =>
    items.map((item, idx) => {
      const Icon = item.icon;
      return (
        <div
          key={`${ariaHidden ? 'dup' : 'main'}-${idx}`}
          aria-hidden={ariaHidden || undefined}
          className="flex items-center gap-3 shrink-0 px-4"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-cyan)]" aria-hidden="true" />
          <Icon className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-primary)]">{item.label}</span>
          <span className="px-1.5 py-0.2 text-[11px] rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)] font-mono">
            {item.stat}
          </span>
          <span className="text-[var(--text-muted)] opacity-50 pl-2" aria-hidden="true">
            //
          </span>
        </div>
      );
    });

  return (
    <div
      aria-label="Platform capabilities ticker"
      className="relative w-full border-y border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] overflow-hidden select-none py-2.5 pl-4 text-xs font-mono tracking-wider uppercase"
    >
      <div className="animate-marquee items-center">
        {renderTrack(false)}
        {renderTrack(true)}
      </div>
    </div>
  );
};
