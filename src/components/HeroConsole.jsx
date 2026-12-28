import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import {
  Scale,
  Search,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Cpu
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { MagicButton } from './magic/index.js';
import { BasementMarquee } from './ui/BasementMarquee.jsx';
import { Badge, Card } from './ui/Card.jsx';
import {
  animateStaggeredEntrance,
  animateNumericCounter,
  prefersReducedMotion
} from '../utils/motion.js';

const ThreeSpatialHero = lazy(() =>
  import('./canvas/ThreeSpatialHero.jsx').then((m) => ({ default: m.ThreeSpatialHero }))
);

export const HeroConsole = ({
  onSelectQuery,
  onNavigateToView,
  onOpenCommandPalette,
  activeDocCount = 6
}) => {
  const { isDark } = useTheme();
  const rootRef = useRef(null);
  const [latencyDisplay, setLatencyDisplay] = useState('32');
  const [groundingDisplay, setGroundingDisplay] = useState('100');
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const cards = rootRef.current?.querySelectorAll('.hero-case-card');
    if (cards?.length) {
      animateStaggeredEntrance(cards, { delay: 120, staggerDelay: 60, duration: 360 });
    }
    const c1 = animateNumericCounter(setLatencyDisplay, 0, 32, { duration: 650 });
    const c2 = animateNumericCounter(setGroundingDisplay, 0, 100, { duration: 750 });
    return () => {
      c1?.pause?.();
      c2?.pause?.();
    };
  }, []);

  const cases = [
    {
      title: 'Consumer Protection: Laptop Defect',
      statute: 'Consumer Protection Act, 2019 (Section 35)',
      status: 'Notice Stage',
      query:
        "I purchased an industrial laptop for 85,000 INR from a registered dealer 4 months ago. The motherboard failed within 30 days and the seller refuses to repair or refund despite 1-year warranty. What is the legal process, which consumer forum handles this, what documents do I need to prepare, and what are my deadlines?"
    },
    {
      title: 'Commercial Tenancy: Section 106 Notice',
      statute: 'Transfer of Property Act, 1882 (Section 106)',
      status: 'Pre-Litigation',
      query:
        'My commercial tenant has not paid rent for the last 3 months under an unexpired monthly lease deed. I want to terminate the tenancy lawfully and regain physical possession of the shop. How do I serve the statutory notice under the Transfer of Property Act, what are the notice periods, and what civil court steps follow if they refuse to vacate?'
    },
    {
      title: 'Cheque Dishonour: Section 138 Notice',
      statute: 'Negotiable Instruments Act, 1881 (Section 138)',
      status: '30-Day Window',
      query:
        "A business client issued a cheque of 4,50,000 INR for goods supplied, which was returned by my bank with the return memo stating 'Funds Insufficient' dated 5 days ago. What is the statutory notice procedure under Section 138 of the Negotiable Instruments Act, what are the mandatory timelines for notice and court complaint, and what documents must be preserved?"
    },
    {
      title: 'Trademark Opposition: Form TM-O',
      statute: 'Trade Marks Act, 1999 (Section 21)',
      status: 'Journal Period',
      query:
        'I want to register a trademark for my software startup under Nice Class 42. What is the procedure for Form TM-A on IP India, what are the official fees for startups, and if a conflicting mark was published in the Trade Marks Journal 2 months ago, how much time do I have to file Form TM-O opposition?'
    }
  ];

  return (
    <div ref={rootRef} className="space-y-10 sm:space-y-12 max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
      {/* Hero Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-5">
          <Badge variant="accent" className="px-3 py-1 tracking-wide uppercase">
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Procedural Legal Intelligence Engine</span>
          </Badge>

          <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight leading-[1.08] font-sans text-[var(--text-primary)]">
            Statutory Clarity.{' '}
            <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 dark:from-blue-400 dark:via-cyan-400 dark:to-emerald-300 bg-clip-text text-transparent">
              Zero Hallucination.
            </span>
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-xl">
            Deterministic retrieval across Indian statutory codes, limitation deadlines, and court registry rules — turning dispute facts into a 10-step source-grounded dossier and printable legal notice.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <MagicButton
              variant="primary"
              size="lg"
              onClick={() => onSelectQuery(cases[0].query)}
            >
              <span>Run Sample Analysis</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </MagicButton>

            <MagicButton
              variant="secondary"
              size="lg"
              icon={Cpu}
              onClick={() => onNavigateToView('performance')}
            >
              Inspect Architecture
            </MagicButton>
          </div>

          {/* Quick Trust Strip */}
          <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)] font-mono">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)]" aria-hidden="true" />
              <span>6-Tier Authority Precedence</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)]" aria-hidden="true" />
              <span>{activeDocCount} Indexed Statutory Acts</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)]" aria-hidden="true" />
              <span>A4 Legal Notice Export</span>
            </span>
          </div>
        </div>

        {/* Right: Lazy-loaded 3D Spatial Kernel */}
        <div className="lg:col-span-5 relative">
          <div className="w-full h-72 sm:h-88 relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-xs">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-radial from-blue-500/10 via-transparent to-transparent pointer-events-none"
            />
            {reducedMotion ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] flex items-center justify-center text-[var(--accent-primary)]">
                  <Scale className="w-7 h-7" aria-hidden="true" />
                </div>
                <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Statutory Knowledge Kernel
                </p>
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">
                    Initializing 3D Kernel...
                  </div>
                }
              >
                <ThreeSpatialHero />
              </Suspense>
            )}
            <div className="absolute bottom-2.5 right-3 text-[11px] font-mono text-[var(--text-muted)] pointer-events-none flex items-center gap-1.5 select-none bg-[var(--bg-glass)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" aria-hidden="true" />
              <span>{reducedMotion ? 'Reduced Motion Active' : 'Drag to Rotate Kernel'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Kinetic Telemetry Marquee */}
      <BasementMarquee />

      {/* Interactive Console Preview */}
      <Card elevated className="p-2 sm:p-3 bg-[var(--bg-surface-subtle)]">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          {/* Interactive Command Trigger Bar (replaces non-working readOnly input) */}
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenCommandPalette?.()}
              className="w-full sm:w-80 flex items-center justify-between gap-2 px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-muted)] transition-colors cursor-pointer text-left"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                <span className="truncate">Search verified statutes or run scenario...</span>
              </span>
              <kbd className="text-[11px] font-mono px-1.5 py-0.2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] shrink-0">
                Ctrl+K
              </kbd>
            </button>

            <Badge variant="success">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>RAG Verified: 100% Grounding</span>
            </Badge>
          </div>

          {/* Key Metric Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-[var(--text-muted)]">Statutory Grounding</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold font-mono text-[var(--text-primary)]">
                  {groundingDisplay}%
                </span>
                <span className="text-xs text-[var(--status-success)] font-mono inline-flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> Steps 9 & 10
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">Zero-hallucination citation protocol</p>
            </div>

            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-[var(--text-muted)]">Indexed Legal Corpus</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold font-mono text-[var(--text-primary)]">
                  {activeDocCount} {activeDocCount === 1 ? 'Act' : 'Acts'}
                </span>
                <span className="text-xs text-[var(--status-warning)] font-mono">Tiers 1–6</span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">Statutes, rules, and procedural timelines</p>
            </div>

            <div className="p-5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">Retrieval Latency</span>
                <span className="w-2 h-2 rounded-full bg-cyan-500" aria-hidden="true" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold font-mono text-[var(--text-primary)]">
                  {latencyDisplay} ms
                </span>
                <span className="text-xs text-[var(--accent-cyan)] font-mono font-medium">Sub-second</span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">Multi-tier priority indexation</p>
            </div>
          </div>

          {/* Limitation Curve + Interactive Scenario Launcher */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
            {/* Statutory Limitation Windows */}
            <div className="lg:col-span-7 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-sm text-[var(--text-primary)]">
                    Statutory Limitation Timelines
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Prescribed compliance and filing windows across indexed statutes
                  </p>
                </div>
                <Badge variant="neutral">Active Periods</Badge>
              </div>

              <div className="h-44 w-full relative pt-2">
                <svg
                  className="w-full h-full"
                  viewBox="0 0 500 150"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Chart illustrating statutory limitation periods from 15-day cure notices up to 2-year consumer complaint limitations"
                >
                  <defs>
                    <linearGradient id="heroCurveGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0284c7" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  <line x1="0" y1="30" x2="500" y2="30" stroke={isDark ? '#1e293b' : '#e2e8f0'} strokeDasharray="3 3" />
                  <line x1="0" y1="75" x2="500" y2="75" stroke={isDark ? '#1e293b' : '#e2e8f0'} strokeDasharray="3 3" />
                  <line x1="0" y1="120" x2="500" y2="120" stroke={isDark ? '#1e293b' : '#e2e8f0'} strokeDasharray="3 3" />

                  <path
                    d="M 0 130 L 60 110 L 140 120 L 220 70 L 300 95 L 380 40 L 440 60 L 500 20 L 500 150 L 0 150 Z"
                    fill="url(#heroCurveGradient)"
                  />

                  <path
                    d="M 0 130 L 60 110 L 140 120 L 220 70 L 300 95 L 380 40 L 440 60 L 500 20"
                    fill="none"
                    stroke={isDark ? '#38bdf8' : '#1d4ed8'}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  <circle cx="220" cy="70" r="4" fill={isDark ? '#38bdf8' : '#1d4ed8'} />
                  <circle cx="380" cy="40" r="4" fill={isDark ? '#38bdf8' : '#1d4ed8'} />
                  <circle cx="500" cy="20" r="4" fill={isDark ? '#38bdf8' : '#1d4ed8'} />
                </svg>

                <div className="flex justify-between text-[11px] font-mono pt-2 border-t border-[var(--border-subtle)] text-[var(--text-muted)] gap-1 overflow-x-auto">
                  <span>15d Cure</span>
                  <span>30d Notice</span>
                  <span>45d Appeal</span>
                  <span>180d Filing</span>
                  <span>2yr Limit</span>
                </div>
              </div>
            </div>

            {/* Verified Statutory Scenarios */}
            <div className="lg:col-span-5 p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-bold text-sm text-[var(--text-primary)]">
                      Verified Statutory Scenarios
                    </h2>
                    <Badge variant="success">Live Corpus</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Select any matter to launch deterministic RAG synthesis
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {cases.map((c, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectQuery(c.query)}
                    className="hero-case-card w-full text-left p-3 border border-[var(--border-subtle)] hover:border-blue-500/50 rounded-md bg-[var(--bg-surface-subtle)] hover:bg-[var(--bg-surface)] cursor-pointer transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-semibold text-xs text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                        {c.title}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] truncate">{c.statute}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="neutral">{c.status}</Badge>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
