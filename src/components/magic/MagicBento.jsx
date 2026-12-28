import React, { useRef, useEffect } from 'react';
import {
  Scale,
  Layers,
  ShieldCheck,
  FileCheck,
  AlertTriangle,
  Building2,
  ArrowRight
} from 'lucide-react';
import { observeScrollReveal, animateHoverLift } from '../../utils/motion.js';

/**
 * Accessible, Anime.js-driven Bento Grid of Lexora's 6 core legal intelligence modules.
 * Each card is a real <button> with keyboard support, clear hierarchy, and reduced-motion safety.
 */
export const MagicBento = ({
  textAutoHide = true,
  onSelectFeature
}) => {
  const gridRef = useRef(null);

  useEffect(() => {
    if (!gridRef.current) return undefined;
    const cards = gridRef.current.querySelectorAll('.legal-bento-card');
    return observeScrollReveal(cards, { staggerDelay: 55, yOffset: 14 });
  }, []);

  const cards = [
    {
      id: 'statutory-search',
      title: 'Hierarchical Statutory Search',
      category: 'Tiers 1 to 6',
      description:
        'Prioritizes primary Acts, Central Regulations, and Notifications over subordinate circulars using BM25 and exact citation matching.',
      icon: Scale,
      tag: 'Tier 1-6 Ranking',
      accentClass: 'text-blue-700 dark:text-blue-400'
    },
    {
      id: 'conflict-engine',
      title: 'Cross-Statute Conflict Detector',
      category: 'Verification',
      description:
        'Flags overlapping deadlines and statutory limitation discrepancies rather than silently picking arbitrary dates.',
      icon: AlertTriangle,
      tag: 'Conflict Engine',
      accentClass: 'text-amber-700 dark:text-amber-400'
    },
    {
      id: 'procedural-steps',
      title: '10-Step Procedural Dossier',
      category: 'Procedural Action',
      description:
        'Synthesizes filing gates, statutory fees, registry locations, and chronological action steps grounded in section chunks.',
      icon: Layers,
      tag: 'Action Plan',
      accentClass: 'text-cyan-700 dark:text-cyan-400'
    },
    {
      id: 'hallucination-firewall',
      title: 'Hallucination Fallback Firewall',
      category: 'Safety Boundary',
      description:
        'Strictly halts generation when statutory backing is missing, issuing formal verification disclaimers without fabrication.',
      icon: ShieldCheck,
      tag: 'Grounding Firewall',
      accentClass: 'text-emerald-700 dark:text-emerald-400'
    },
    {
      id: 'evidence-checklist',
      title: 'Interactive Evidence Checklist',
      category: 'Evidentiary Audit',
      description:
        'Itemizes required certified copies, sworn affidavits, statutory receipts, and identity proofs for competent court registries.',
      icon: FileCheck,
      tag: 'Evidence Audit',
      accentClass: 'text-blue-700 dark:text-blue-400'
    },
    {
      id: 'registry-portals',
      title: 'Statutory Registry Gateways',
      category: 'Jurisdiction',
      description:
        'Maps competent adjudicatory bodies, e-filing portals, and regional territorial limits across Indian consumer and commercial law.',
      icon: Building2,
      tag: 'Registry Gateways',
      accentClass: 'text-[var(--text-secondary)]'
    }
  ];

  const handlePointerMove = (e) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectFeature?.(card.id)}
            onMouseMove={handlePointerMove}
            onMouseEnter={(e) => animateHoverLift(e.currentTarget, true)}
            onMouseLeave={(e) => animateHoverLift(e.currentTarget, false)}
            className="legal-bento-card group relative text-left rounded-xl border border-[var(--border-subtle)] hover:border-blue-500/40 bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4 cursor-pointer overflow-hidden transition-colors duration-200 min-h-[210px]"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            {/* Subtle CSS cursor spotlight */}
            <div
              aria-hidden="true"
              className="spotlight-overlay absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{
                background:
                  'radial-gradient(260px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), var(--accent-soft), transparent 75%)'
              }}
            />

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className={`text-[11px] font-mono uppercase tracking-wider font-semibold truncate ${card.accentClass}`}>
                  {card.category}
                </span>
              </div>

              <span className="text-[11px] font-mono px-2 py-0.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-muted)] shrink-0">
                {card.tag}
              </span>
            </div>

            {/* Body */}
            <div className="relative z-10 space-y-1.5 my-auto">
              <h3 className="font-bold text-sm tracking-tight text-[var(--text-primary)]">
                {card.title}
              </h3>
              <p
                className={`text-xs leading-relaxed text-[var(--text-secondary)] ${
                  textAutoHide ? 'line-clamp-3' : ''
                }`}
              >
                {card.description}
              </p>
            </div>

            {/* Footer */}
            <div className="relative z-10 w-full pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-medium text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors">
              <span className="inline-flex items-center gap-1">
                <span>Inspect workflow</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </span>
              <span className="text-[11px] font-mono opacity-80">0{idx + 1}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
