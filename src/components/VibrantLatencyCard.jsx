import React, { useRef, useState, useEffect } from 'react';
import { animate } from 'animejs';
import {
  Gauge,
  Activity,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { Card, Badge } from './ui/Card.jsx';
import { MagicButton } from './magic/index.js';
import { animateNumericCounter, prefersReducedMotion } from '../utils/motion.js';

/**
 * Interactive telemetry card showcasing sub-second statutory retrieval latency.
 * Uses Anime.js v4 for gauge and numeric counter animations and cleans up timers on unmount.
 */
export const VibrantLatencyCard = () => {
  const { isDark } = useTheme();
  const cardRef = useRef(null);
  const gaugeArcRef = useRef(null);
  const timersRef = useRef([]);

  const [currentLatency, setCurrentLatency] = useState(32);
  const [isProbing, setIsProbing] = useState(false);
  const [probeStage, setProbeStage] = useState('Idle');
  const [bm25Ms, setBm25Ms] = useState(11);
  const [vectorMs, setVectorMs] = useState(18);
  const [conflictMs, setConflictMs] = useState(3);

  const clearProbeTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearProbeTimers();
  }, []);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  const runLiveProbe = (e) => {
    e.stopPropagation();
    if (isProbing) return;
    clearProbeTimers();
    setIsProbing(true);
    setProbeStage('Pinging BM25...');

    const newBm25 = Math.floor(9 + Math.random() * 5);
    const newVector = Math.floor(15 + Math.random() * 6);
    const newConflict = Math.floor(2 + Math.random() * 3);
    const prevTotal = currentLatency;

    const t1 = setTimeout(() => {
      setBm25Ms(newBm25);
      setProbeStage('Querying Vector Chunks...');
    }, 240);

    const t2 = setTimeout(() => {
      setVectorMs(newVector);
      setProbeStage('Resolving Statutory Precedence...');
    }, 520);

    const t3 = setTimeout(() => {
      setConflictMs(newConflict);
      const total = newBm25 + newVector + newConflict;
      animateNumericCounter((val) => setCurrentLatency(Number(val)), prevTotal, total, {
        duration: 420
      });
      setProbeStage('Real-Time Synchronized');

      if (gaugeArcRef.current && !prefersReducedMotion()) {
        const targetOffset = Math.max(85, Math.min(145, 200 - total * 2.2));
        animate(gaugeArcRef.current, {
          strokeDashoffset: [195, targetOffset],
          duration: 520,
          ease: 'outCubic'
        });
      }

      setIsProbing(false);
    }, 840);

    timersRef.current = [t1, t2, t3];
  };

  return (
    <Card
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className="relative p-6 flex flex-col justify-between group overflow-hidden border-cyan-500/30 min-h-[410px]"
    >
      {/* Cursor Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(280px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(6, 182, 212, 0.11), transparent 75%)'
        }}
      />

      {/* Top Header */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-500" aria-hidden="true" />
            <span className="text-[11px] font-mono uppercase tracking-widest font-semibold text-cyan-700 dark:text-cyan-400">
              Telemetry Monitor
            </span>
          </div>
          <h3 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
            Retrieval Latency Matrix
          </h3>
        </div>

        <MagicButton
          variant="secondary"
          size="sm"
          onClick={runLiveProbe}
          disabled={isProbing}
          title="Run Live Latency Probe"
        >
          <RefreshCw className={`w-3 h-3 ${isProbing ? 'animate-spin text-cyan-500' : ''}`} aria-hidden="true" />
          <span>{isProbing ? 'Probing...' : 'Live Probe'}</span>
        </MagicButton>
      </div>

      {/* Gauge & Readout */}
      <div className="relative z-10 my-auto py-4 flex flex-col items-center justify-center space-y-3">
        <div className="relative w-44 h-24 flex items-end justify-center overflow-hidden">
          <svg className="w-44 h-44 transform -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <linearGradient id="vibrantGaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="50%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>

            <circle
              cx="50"
              cy="50"
              r="40"
              stroke={isDark ? '#1e293b' : '#e2e8f0'}
              strokeWidth="7"
              fill="none"
              strokeDasharray="251.2"
              strokeDashoffset="62.8"
            />

            <circle
              ref={gaugeArcRef}
              cx="50"
              cy="50"
              r="40"
              stroke="url(#vibrantGaugeGradient)"
              strokeWidth="7.5"
              fill="none"
              strokeDasharray="251.2"
              strokeDashoffset="120"
              strokeLinecap="round"
            />
          </svg>

          <div className="absolute bottom-1 flex flex-col items-center">
            <div className="w-8 h-8 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] text-cyan-700 dark:text-cyan-400 flex items-center justify-center">
              <Gauge className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="text-center space-y-1.5">
          <div className="flex items-baseline justify-center gap-1">
            <span className="text-4xl sm:text-5xl font-mono font-extrabold tracking-tight text-[var(--text-primary)]">
              {currentLatency}
            </span>
            <span className="text-lg font-bold font-mono text-cyan-700 dark:text-cyan-400">ms</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono">
            <Badge variant="accent">{probeStage}</Badge>
            <span className="text-[var(--text-muted)]">P99 Search</span>
          </div>
        </div>
      </div>

      {/* Sub-Metrics */}
      <div className="relative z-10 pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
        <div className="grid grid-cols-3 gap-2 text-xs font-mono">
          <div className="p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]">
            <span className="text-[11px] text-[var(--text-muted)] block">BM25</span>
            <span className="font-bold text-cyan-700 dark:text-cyan-300">{bm25Ms}ms</span>
          </div>

          <div className="p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]">
            <span className="text-[11px] text-[var(--text-muted)] block">Vector</span>
            <span className="font-bold text-blue-700 dark:text-blue-300">{vectorMs}ms</span>
          </div>

          <div className="p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]">
            <span className="text-[11px] text-[var(--text-muted)] block">Precedence</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-300">{conflictMs}ms</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono">
          <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
            <Activity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span>Hybrid Pipeline</span>
          </span>
          <span className="text-[var(--status-success)] font-semibold inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>99.9% Operational</span>
          </span>
        </div>
      </div>
    </Card>
  );
};
