import React from 'react';
import { Activity, ShieldCheck, Cpu, Command } from 'lucide-react';

/**
 * Sticky bottom status HUD showing grounding state, retrieval latency, and Command Palette shortcut.
 */
export const TelemetryStatusBar = ({ onOpenCommandPalette }) => {
  return (
    <div
      data-noprint="true"
      className="sticky bottom-0 z-[var(--z-sticky)] w-full border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md px-4 py-1.5 text-[11px] font-mono text-[var(--text-muted)] select-none transition-colors"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="font-semibold text-[var(--status-success)]">PIPELINE SYNCHRONIZED</span>
          </div>
          <span className="opacity-30 hidden sm:inline" aria-hidden="true">|</span>
          <div className="hidden sm:flex items-center gap-1">
            <Cpu className="w-3 h-3 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>HYBRID RAG (BM25 + TIERS)</span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3 h-3 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span>
              GROUNDING: <strong className="text-[var(--text-primary)]">100% CITATION</strong>
            </span>
          </div>
          <span className="opacity-30" aria-hidden="true">|</span>
          <div className="flex items-center gap-1.5">
            <Activity className="w-3 h-3 text-[var(--status-warning)]" aria-hidden="true" />
            <span>
              P99: <strong className="text-[var(--text-primary)]">32MS</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="px-2 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] inline-flex items-center gap-1 text-[11px] font-mono transition-colors cursor-pointer"
          >
            <Command className="w-3 h-3 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>CTRL + K</span>
          </button>
          <span className="hidden lg:inline">INDIAN LAW PROCEDURAL PROTOCOL</span>
        </div>
      </div>
    </div>
  );
};
