import React, { useState, useRef, useEffect, useCallback } from 'react';
import { HeroConsole } from './components/HeroConsole.jsx';
import { PerformanceSection } from './components/PerformanceSection.jsx';
import { AssistantView } from './components/AssistantView.jsx';
import { KnowledgeBaseView } from './components/KnowledgeBaseView.jsx';
import { PrivacyPolicyView } from './components/PrivacyPolicyView.jsx';
import { TermsView } from './components/TermsView.jsx';
import { DomainSettingsModal } from './components/DomainSettingsModal.jsx';
import { LenisProvider, useLenisScroll, useLenisControls } from './components/smooth/LenisProvider.jsx';
import { CommandPalette } from './components/ui/CommandPalette.jsx';
import { TelemetryStatusBar } from './components/ui/TelemetryStatusBar.jsx';
import { Button } from './components/ui/Button.jsx';
import { ragEngine } from './services/ragEngine.js';
import { animatePanelEntrance } from './utils/motion.js';
import {
  Scale,
  Globe,
  Database,
  Cpu,
  MessageSquare,
  Search,
  Menu,
  X,
  Sun,
  Moon
} from 'lucide-react';
import { useTheme } from './context/ThemeContext.jsx';

const ScrollProgressLine = () => {
  const barRef = useRef(null);

  const handleScroll = useCallback(({ progress }) => {
    if (barRef.current) {
      barRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, progress || 0))})`;
    }
  }, []);

  useLenisScroll(handleScroll);

  return (
    <div
      aria-hidden="true"
      className="absolute bottom-0 left-0 right-0 h-[2px] bg-transparent pointer-events-none overflow-hidden"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-500"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
};

const AppShell = () => {
  const { isDark, toggleTheme } = useTheme();
  const { scrollTo } = useLenisControls();
  const mainRef = useRef(null);

  const [currentView, setCurrentView] = useState('overview'); // 'overview' | 'assistant' | 'performance' | 'knowledge' | 'privacy' | 'terms'
  const [docCount, setDocCount] = useState(ragEngine.getAllDocuments().length);
  const [isDomainModalOpen, setIsDomainModalOpen] = useState(false);
  const [selectedScenarioQuery, setSelectedScenarioQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [currentDomain, setCurrentDomain] = useState(() => {
    return localStorage.getItem('legal_rag_custom_domain') || 'legal-rag.internal';
  });

  const navigateTo = useCallback((view) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
    scrollTo(0, { immediate: true });
  }, [scrollTo]);

  useEffect(() => {
    if (mainRef.current) {
      animatePanelEntrance(mainRef.current, { yOffset: 6, scaleFrom: 1, duration: 240 });
    }
  }, [currentView]);

  const handleSaveDomain = (newDomain) => {
    setCurrentDomain(newDomain);
    localStorage.setItem('legal_rag_custom_domain', newDomain);
  };

  const handleCorpusUpdated = () => {
    setDocCount(ragEngine.getAllDocuments().length);
  };

  const handleSelectQueryFromHero = (queryText) => {
    setSelectedScenarioQuery(queryText);
    navigateTo('assistant');
  };

  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'assistant', label: 'Agent Workspace', icon: MessageSquare },
    { id: 'performance', label: 'Architecture', icon: Cpu },
    { id: 'knowledge', label: 'Corpus', icon: Database, badge: docCount },
    { id: 'privacy', label: 'Privacy' },
    { id: 'terms', label: 'Terms' }
  ];

  return (
    <div className="min-h-screen relative font-sans flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Skip to content link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[var(--z-toast)] focus:px-3.5 focus:py-2 focus:rounded-md focus:bg-blue-700 focus:text-white focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Subtle ambient micro-grid */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 opacity-[0.03] dark:opacity-[0.045]"
        style={{
          backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-[var(--z-header)] h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between transition-colors duration-200">
        {/* Brand Trigger */}
        <button
          type="button"
          onClick={() => navigateTo('overview')}
          className="flex items-center gap-2.5 text-left group cursor-pointer rounded-md py-1 pr-2 transition-colors shrink-0 whitespace-nowrap"
        >
          <div className="w-9 h-9 rounded-md border border-blue-700 dark:border-blue-500/40 bg-blue-700 dark:bg-blue-600/20 text-white dark:text-blue-400 flex items-center justify-center shadow-xs transition-colors group-hover:bg-blue-800 dark:group-hover:border-blue-400 shrink-0">
            <Scale className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm sm:text-base tracking-tight text-[var(--text-primary)]">
                Lexora
              </span>
              <span className="text-[11px] font-mono px-1.5 py-0.2 rounded-sm border border-blue-200 dark:border-blue-800/80 bg-blue-50 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 font-semibold">
                v2.0
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] hidden xl:block font-medium leading-tight">
              Procedural Legal Intelligence
            </p>
          </div>
        </button>

        {/* Primary Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-xs font-medium gap-1 shrink-0"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => navigateTo(item.id)}
                className={`px-2 xl:px-2.5 py-1.5 rounded-md transition-all duration-150 inline-flex items-center gap-1.5 cursor-pointer border whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-800 dark:border-blue-500 font-semibold shadow-xs'
                    : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-mono px-1.5 py-0.2 rounded-sm font-semibold ${
                      isActive
                        ? 'bg-blue-800 dark:bg-blue-700 text-white'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCommandPaletteOpen(true)}
            title="Open Command Kernel (Ctrl+K)"
            aria-label="Search or jump to command (Ctrl+K)"
            className="hidden xl:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] text-xs font-mono text-[var(--text-secondary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <span>Search...</span>
            <kbd className="px-1.5 py-0.2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[11px] text-[var(--text-muted)]">
              Ctrl+K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsDomainModalOpen(true)}
            title={`Configure domain (${currentDomain})`}
            aria-label={`Configure domain (${currentDomain})`}
            className="hidden sm:inline-flex items-center gap-1.5 p-2 xl:px-2.5 xl:py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] text-xs font-mono text-[var(--text-secondary)] transition-colors cursor-pointer whitespace-nowrap max-w-[170px]"
          >
            <Globe className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline truncate">{currentDomain}</span>
          </button>

          <Button
            variant="primary"
            size="sm"
            icon={MessageSquare}
            onClick={() => navigateTo('assistant')}
            className="hidden sm:inline-flex whitespace-nowrap"
          >
            Launch Agent
          </Button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <ScrollProgressLine />
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="lg:hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-1.5 text-xs relative z-[var(--z-sticky)]"
        >
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => navigateTo(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-md font-medium flex items-center justify-between transition-colors ${
                  isActive
                    ? 'bg-blue-700 dark:bg-blue-600 text-white font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.2 rounded ${
                      isActive
                        ? 'bg-blue-800 text-white'
                        : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-[var(--border-subtle)] flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsCommandPaletteOpen(true);
                setMobileMenuOpen(false);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] text-xs font-mono text-[var(--text-secondary)]"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Command Palette</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsDomainModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] text-xs font-mono text-[var(--text-secondary)] truncate"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{currentDomain}</span>
            </button>
          </div>
        </nav>
      )}

      {/* Main Content */}
      <main id="main-content" ref={mainRef} className="flex-1 relative z-[var(--z-base)]">
        {currentView === 'overview' && (
          <div className="space-y-4">
            <HeroConsole
              onSelectQuery={handleSelectQueryFromHero}
              onNavigateToView={navigateTo}
              onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
              activeDocCount={docCount}
            />
            <div className="border-t border-[var(--border-subtle)]">
              <PerformanceSection onSelectCategory={() => navigateTo('assistant')} />
            </div>
          </div>
        )}

        {currentView === 'assistant' && (
          <AssistantView
            selectedScenarioQuery={selectedScenarioQuery}
            onClearSelectedQuery={() => setSelectedScenarioQuery('')}
          />
        )}

        {currentView === 'performance' && (
          <PerformanceSection onSelectCategory={() => navigateTo('assistant')} />
        )}

        {currentView === 'knowledge' && (
          <KnowledgeBaseView onCorpusUpdated={handleCorpusUpdated} />
        )}

        {currentView === 'privacy' && <PrivacyPolicyView />}

        {currentView === 'terms' && <TermsView />}
      </main>

      {/* Institutional Legal Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] text-xs py-8 mt-auto transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 border border-[var(--border-strong)] rounded-md flex items-center justify-center bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]">
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <span className="font-semibold text-[var(--text-primary)]">Lexora</span>
            <span className="opacity-40" aria-hidden="true">|</span>
            <span>Procedural Legal Intelligence Platform</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'assistant', label: 'Workspace' },
              { id: 'knowledge', label: 'Corpus' },
              { id: 'privacy', label: 'Privacy Policy' },
              { id: 'terms', label: 'Terms' }
            ].map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => navigateTo(link.id)}
                className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono">
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Host: {currentDomain}</span>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-5 pt-4 border-t border-[var(--border-subtle)] text-center text-xs leading-relaxed">
          This system is an automated procedural guidance engine based on retrieved statutory documents. It does not constitute formal legal representation or advocacy.
        </div>
      </footer>

      <DomainSettingsModal
        isOpen={isDomainModalOpen}
        onClose={() => setIsDomainModalOpen(false)}
        currentDomain={currentDomain}
        onSaveDomain={handleSaveDomain}
      />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onOpen={() => setIsCommandPaletteOpen(true)}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectScenario={handleSelectQueryFromHero}
        onNavigate={navigateTo}
      />

      <TelemetryStatusBar onOpenCommandPalette={() => setIsCommandPaletteOpen(true)} />
    </div>
  );
};

export function App() {
  return (
    <LenisProvider>
      <AppShell />
    </LenisProvider>
  );
}
