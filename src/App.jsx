import React, { useState, useRef, useEffect, useCallback, lazy, Suspense } from 'react';
import { HeroConsole } from './components/HeroConsole.jsx';
const PerformanceSection = lazy(() => import('./components/PerformanceSection.jsx').then(m => ({ default: m.PerformanceSection })));
import { AssistantView } from './components/AssistantView.jsx';
import { KnowledgeBaseView } from './components/KnowledgeBaseView.jsx';
import { PrivacyPolicyView } from './components/PrivacyPolicyView.jsx';
import { TermsView } from './components/TermsView.jsx';
import { DomainSettingsModal } from './components/DomainSettingsModal.jsx';
import { LenisProvider, useLenisScroll, useLenisControls } from './components/smooth/LenisProvider.jsx';
import { CommandPalette } from './components/ui/CommandPalette.jsx';
import { ragEngine } from './services/ragEngine.js';
import { animatePanelEntrance } from './utils/motion.js';
import {
  Scale,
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
      const animation = animatePanelEntrance(mainRef.current, { yOffset: 6, scaleFrom: 1, duration: 240 });
      return () => animation?.revert();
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
    { id: 'overview', label: 'Home' },
    { id: 'assistant', label: 'Ask Lexora', icon: MessageSquare },
    { id: 'performance', label: 'How it works', icon: Cpu },
    { id: 'knowledge', label: 'Legal sources', icon: Database, badge: docCount },
    { id: 'privacy', label: 'Privacy' },
    { id: 'terms', label: 'Terms' }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a href="#main-content" className="lexora-skip">Skip to main content</a>
      <header className="lexora-header">
        <div className="lexora-header-inner">
          <button onClick={() => navigateTo('overview')} className="lexora-brand" aria-label="Lexora home"><span className="lexora-brand-mark"><Scale aria-hidden="true" className="w-5 h-5" /></span>Lexora<span className="lexora-brand-caption">Legal clarity</span></button>
          <nav aria-label="Primary navigation" className="hidden lg:flex gap-1">{navItems.filter(item => !['privacy', 'terms'].includes(item.id)).map(item => <button key={item.id} onClick={() => navigateTo(item.id)} aria-current={currentView === item.id ? 'page' : undefined} className="lexora-nav-link">{item.label}</button>)}</nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <button className="lexora-icon-button" onClick={() => setIsCommandPaletteOpen(true)} aria-label="Open shortcuts (Ctrl+K)"><Search className="w-5 h-5" aria-hidden="true" /></button>
            <button className="lexora-icon-button" onClick={toggleTheme} aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>{isDark ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}</button>
            <button className="lexora-icon-button lg:hidden" onClick={() => setMobileMenuOpen(prev => !prev)} aria-expanded={mobileMenuOpen} aria-controls="mobile-nav-drawer" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}>{mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}</button>
          </div>
        </div>
        <ScrollProgressLine />
      </header>
      {mobileMenuOpen && <nav id="mobile-nav-drawer" aria-label="Mobile navigation" className="lg:hidden p-4 grid grid-cols-2 gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">{navItems.map(item => <button key={item.id} onClick={() => navigateTo(item.id)} className="lexora-nav-link" aria-current={currentView === item.id ? 'page' : undefined}>{item.label}</button>)}</nav>}
      <main id="main-content" tabIndex={-1} ref={mainRef} className="flex-1 min-w-0">
        <Suspense fallback={<div role="status" className="p-12 text-center">Opening page…</div>}>
          {currentView === 'overview' && <HeroConsole onSelectQuery={handleSelectQueryFromHero} onNavigateToView={navigateTo} onOpenCommandPalette={() => setIsCommandPaletteOpen(true)} activeDocCount={docCount} />}
          {currentView === 'assistant' && <AssistantView selectedScenarioQuery={selectedScenarioQuery} onClearSelectedQuery={() => setSelectedScenarioQuery('')} />}
          {currentView === 'performance' && <PerformanceSection onSelectCategory={() => navigateTo('assistant')} />}
          {currentView === 'knowledge' && <KnowledgeBaseView onCorpusUpdated={handleCorpusUpdated} />}
          {currentView === 'privacy' && <PrivacyPolicyView />}
          {currentView === 'terms' && <TermsView />}
        </Suspense>
      </main>
      <footer className="lexora-footer">
        <div className="flex flex-wrap items-center justify-between gap-6"><div><span className="font-serif text-2xl">Lexora</span><p className="text-sm text-[var(--text-muted)] mt-1">A clearer place to begin.</p></div><nav aria-label="Footer navigation" className="flex flex-wrap gap-2">{navItems.filter(item => ['knowledge','privacy','terms'].includes(item.id)).map(item => <button key={item.id} onClick={() => navigateTo(item.id)} className="lexora-nav-link">{item.label}</button>)}<button className="lexora-nav-link" onClick={() => setIsDomainModalOpen(true)} aria-label={`Configure domain (${currentDomain})`}>Domain settings</button></nav></div>
        <p className="text-xs text-[var(--text-muted)] mt-7 pt-5 border-t border-[var(--border-subtle)]">Lexora provides automated guidance based on retrieved legal documents. It does not provide legal representation. Review important decisions with a qualified professional.</p>
      </footer>
      <DomainSettingsModal isOpen={isDomainModalOpen} onClose={() => setIsDomainModalOpen(false)} currentDomain={currentDomain} onSaveDomain={handleSaveDomain} />
      <CommandPalette isOpen={isCommandPaletteOpen} onOpen={() => setIsCommandPaletteOpen(true)} onClose={() => setIsCommandPaletteOpen(false)} onSelectScenario={handleSelectQueryFromHero} onNavigate={navigateTo} />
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
