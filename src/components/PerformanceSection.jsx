import React, { useEffect, useRef } from 'react';
import { MagicBento } from './magic/index.js';
import { VibrantLatencyCard } from './VibrantLatencyCard.jsx';
import { IsometricAuthorityCard } from './IsometricAuthorityCard.jsx';
import { HolographicGroundingCard } from './HolographicGroundingCard.jsx';
import { Badge, Card } from './ui/Card.jsx';
import { useLenisControls } from './smooth/LenisProvider.jsx';
import { observeScrollReveal } from '../utils/motion.js';

export const PerformanceSection = ({ onSelectCategory }) => {
  const sectionRef = useRef(null);
  const { subscribeScroll, reducedMotion } = useLenisControls();

  useEffect(() => {
    const targets = sectionRef.current?.querySelectorAll('.perf-reveal');
    if (!targets?.length) return undefined;
    return observeScrollReveal(targets, { staggerDelay: 50, yOffset: 8, subscribeScroll });
  }, [subscribeScroll, reducedMotion]);

  return (
    <section ref={sectionRef} className="py-12 sm:py-16 px-4 sm:px-6 max-w-6xl mx-auto space-y-12">
      {/* Section Header */}
      <div className="perf-reveal flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <Badge variant="warning" className="px-3 py-1 tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            <span>How Lexora works</span>
          </Badge>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-sans leading-tight text-[var(--text-primary)]">
            From your question to{' '}
            <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 dark:from-amber-400 dark:via-orange-400 dark:to-rose-400 bg-clip-text text-transparent">
              a useful starting point
            </span>
          </h1>

          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            Every statutory procedure is engineered for real-time speed, source grounding, and hierarchical authority so legal workflows remain verifiable from query to notice.
          </p>
        </div>

        <Card className="p-4 space-y-1.5 max-w-xs shrink-0">
          <div className="flex items-center justify-between gap-4 text-xs font-mono">
            <span className="text-[var(--text-muted)]">Retrieval approach</span>
            <span className="text-[var(--status-success)] font-semibold">Source-led</span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            BM25 Lexical + Tier Weighting + Citation Firewall
          </p>
        </Card>
      </div>

      <p className="text-sm text-[var(--text-muted)]">The cards below illustrate the retrieval workflow. Timing and status examples are demonstrations, not live service measurements.</p>
      {/* 3 Interactive Telemetry Cards */}
      <div className="perf-reveal grid grid-cols-1 md:grid-cols-3 gap-6">
        <VibrantLatencyCard />
        <IsometricAuthorityCard />
        <HolographicGroundingCard />
      </div>

      {/* Architectural Modules Bento Grid */}
      <div className="perf-reveal space-y-5 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Core Architectural Modules
              </h3>
              <Badge variant="accent">6 Pillars</Badge>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              Modular statutory retrieval, conflict detection, and citation firewall components.
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--accent-primary)] self-start sm:self-auto">
            Select any module to open workspace
          </span>
        </div>

        <MagicBento
          onSelectFeature={(id) => {
            onSelectCategory?.(id);
          }}
        />
      </div>
    </section>
  );
};
