import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Scale,
  MessageSquare,
  Cpu,
  Database,
  Sun,
  Moon,
  ArrowRight
} from 'lucide-react';
import { useDialogFocus } from './useDialogFocus.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { ragEngine } from '../../services/ragEngine.js';
import { animatePanelEntrance } from '../../utils/motion.js';

/**
 * Keyboard-first Command Palette (Ctrl+K / Cmd+K) for instant navigation,
 * verified scenario execution, and theme toggling.
 */
export const CommandPalette = ({ isOpen, onOpen, onClose, onSelectScenario, onNavigate }) => {
  const { isDark, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  useDialogFocus(isOpen, dialogRef);

  const docCount = ragEngine.getAllDocuments().length;

  const actions = useMemo(
    () => [
      {
        id: 'sc-consumer',
        title: 'Run Consumer Dispute Analysis',
        subtitle: 'Defective laptop, 15-day notice under CPA 2019 Section 35',
        category: 'Verified Scenarios',
        icon: Scale,
        onRun: () => {
          onSelectScenario(
            'I purchased an industrial laptop for 85,000 INR from a registered dealer 4 months ago. The motherboard failed within 30 days and the seller refuses to repair or refund despite 1-year warranty. What is the legal process, which consumer forum handles this, what documents do I need to prepare, and what are my deadlines?'
          );
          onClose();
        }
      },
      {
        id: 'sc-cheque',
        title: 'Run Cheque Dishonour Analysis (S.138)',
        subtitle: 'Section 138 statutory demand notice and 30-day complaint window',
        category: 'Verified Scenarios',
        icon: Scale,
        onRun: () => {
          onSelectScenario(
            "A business client issued a cheque of 4,50,000 INR for goods supplied, which was returned by my bank with the return memo stating 'Funds Insufficient' dated 5 days ago. What is the statutory notice procedure under Section 138 of the Negotiable Instruments Act, what are the mandatory timelines for notice and court complaint, and what documents must be preserved?"
          );
          onClose();
        }
      },
      {
        id: 'sc-tenancy',
        title: 'Run Commercial Lease Termination (S.106)',
        subtitle: 'Eviction notice, rent arrears, and Transfer of Property Act',
        category: 'Verified Scenarios',
        icon: Scale,
        onRun: () => {
          onSelectScenario(
            'My commercial tenant has not paid rent for the last 3 months under an unexpired monthly lease deed. I want to terminate the tenancy lawfully and regain physical possession of the shop. How do I serve the statutory notice under the Transfer of Property Act, what are the notice periods, and what civil court steps follow if they refuse to vacate?'
          );
          onClose();
        }
      },
      {
        id: 'sc-trademark',
        title: 'Run Trademark Opposition Procedure',
        subtitle: 'Form TM-A & Form TM-O timelines under Trade Marks Act 1999',
        category: 'Verified Scenarios',
        icon: Scale,
        onRun: () => {
          onSelectScenario(
            'I want to register a trademark for my software startup under Nice Class 42. What is the procedure for Form TM-A on IP India, what are the official fees for startups, and if a conflicting mark was published in the Trade Marks Journal 2 months ago, how much time do I have to file Form TM-O opposition?'
          );
          onClose();
        }
      },
      {
        id: 'nav-assistant',
        title: 'Open Agent Workspace & Dossier Pane',
        subtitle: 'Interactive procedural consultation workspace',
        category: 'Navigation',
        icon: MessageSquare,
        onRun: () => {
          onNavigate('assistant');
          onClose();
        }
      },
      {
        id: 'nav-performance',
        title: 'Inspect Architecture & Telemetry',
        subtitle: 'Latency matrix, 6-tier precedence, and grounding modules',
        category: 'Navigation',
        icon: Cpu,
        onRun: () => {
          onNavigate('performance');
          onClose();
        }
      },
      {
        id: 'nav-corpus',
        title: 'Explore Statutory Corpus Repository',
        subtitle: `Browse ${docCount} indexed statutory acts and section chunks`,
        category: 'Navigation',
        icon: Database,
        onRun: () => {
          onNavigate('knowledge');
          onClose();
        }
      },
      {
        id: 'theme-toggle',
        title: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: 'Toggle application color scheme',
        category: 'Preferences',
        icon: isDark ? Sun : Moon,
        onRun: () => {
          toggleTheme();
          onClose();
        }
      }
    ],
    [docCount, isDark, onClose, onNavigate, onSelectScenario, toggleTheme]
  );

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      if (dialogRef.current) {
        const animation = animatePanelEntrance(dialogRef.current, { yOffset: 10, scaleFrom: 0.98, duration: 200 });
        inputRef.current?.focus();
        return () => animation?.revert();
      }
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onOpen?.();
        return;
      }

      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % (filteredActions.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + (filteredActions.length || 1)) % (filteredActions.length || 1));
      } else if (e.key === 'Enter' && document.activeElement === inputRef.current) {
        e.preventDefault();
        filteredActions[selectedIndex]?.onRun();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpen, onClose, selectedIndex, filteredActions]);

  useEffect(() => {
    if (isOpen) dialogRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center pt-16 sm:pt-20 p-4 bg-slate-950/70 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Lexora Command Palette"
        className="w-full max-w-xl rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] overflow-hidden flex flex-col max-h-[80vh]"
        style={{ boxShadow: 'var(--shadow-elevated)' }}
      >
        {/* Search Input Header */}
        <div className="p-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex items-center gap-3">
          <Search className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded={isOpen}
            aria-controls="lexora-shortcut-results"
            aria-activedescendant={filteredActions[selectedIndex] ? `shortcut-${filteredActions[selectedIndex].id}` : undefined}
            aria-autocomplete="list"
            type="text"
            aria-label="Search shortcuts and example questions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a shortcut or example question..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none font-sans"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="min-h-11 px-3 text-xs font-mono rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Action List */}
        <div id="lexora-shortcut-results" role="listbox" aria-label="Available commands" className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredActions.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)] font-mono">
              No matching legal procedures or commands found.
            </div>
          ) : (
            filteredActions.map((action, idx) => {
              const Icon = action.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={action.id}
                  id={`shortcut-${action.id}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={action.onRun}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full text-left p-2.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors border ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40 text-[var(--text-primary)]'
                      : 'border-transparent hover:bg-[var(--bg-surface-subtle)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-800 dark:border-blue-500'
                          : 'bg-[var(--bg-surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs tracking-tight truncate">{action.title}</div>
                      <div className="text-xs text-[var(--text-muted)] truncate">{action.subtitle}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-2">
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-muted)]">
                      {action.category}
                    </span>
                    {isSelected && (
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-3.5 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[11px] font-mono flex items-center justify-between text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ to navigate</span>
            <span>↵ to select</span>
          </div>
          <span>Lexora shortcuts</span>
        </div>
      </div>
    </div>
  );
};
