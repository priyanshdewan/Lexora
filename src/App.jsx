import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, lazy, Suspense } from 'react';
import { HeroConsole } from './components/HeroConsole.jsx';
const PerformanceSection = lazy(() => import('./components/PerformanceSection.jsx').then(m => ({ default: m.PerformanceSection })));
import { AssistantView } from './components/AssistantView.jsx';
import { KnowledgeBaseView } from './components/KnowledgeBaseView.jsx';
import { PrivacyPolicyView } from './components/PrivacyPolicyView.jsx';
import { TermsView } from './components/TermsView.jsx';
import { DomainSettingsModal } from './components/DomainSettingsModal.jsx';
import { LenisProvider, useLenisScroll, useLenisControls } from './components/smooth/LenisProvider.jsx';
import { CommandPalette } from './components/ui/CommandPalette.jsx';
import { listDocuments } from './services/api.js';
import { animatePageEntrance } from './utils/motion.js';
import {
  Search,
  Menu,
  X,
  Sun,
  Moon
} from 'lucide-react';
import { useTheme } from './context/ThemeContext.jsx';

const NAV_ITEMS = [
  { id: 'overview', label: 'Home' },
  { id: 'assistant', label: 'Ask Lexora' },
  { id: 'performance', label: 'How it works' },
  { id: 'knowledge', label: 'Legal sources' }
];
const FOOTER_ITEMS = [
  { id: 'knowledge', label: 'Legal sources' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'terms', label: 'Terms' }
];
const MOBILE_ITEMS = [...NAV_ITEMS, ...FOOTER_ITEMS.slice(1)];

/** Primary links with a marker that slides to the current page. */
const PrimaryNav = ({ currentView, onNavigate }) => {
  const navRef = useRef(null);
  const markerRef = useRef(null);

  useLayoutEffect(() => {
    const place = () => {
      const current = navRef.current?.querySelector('[aria-current="page"]');
      const marker = markerRef.current;
      if (!marker) return;
      marker.style.opacity = current ? '1' : '0';
      if (current) marker.style.transform = `translateX(${current.offsetLeft}px) scaleX(${current.offsetWidth})`;
    };
    place();
    const observer = new ResizeObserver(place);
    // Button widths change when the web font arrives, even if the nav itself does not resize.
    [navRef.current, ...navRef.current.querySelectorAll('button')].forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [currentView]);

  return (
    <nav ref={navRef} aria-label="Primary navigation" className="lexora-nav">
      {NAV_ITEMS.map((item) => (
        <button key={item.id} type="button" onClick={() => onNavigate(item.id)} aria-current={currentView === item.id ? 'page' : undefined} className="lexora-nav-link">
          {item.label}
        </button>
      ))}
      <span ref={markerRef} aria-hidden="true" className="lexora-nav-marker" />
    </nav>
  );
};

const AppShell = () => {
  const { isDark, toggleTheme } = useTheme();
  const { scrollTo } = useLenisControls();
  const mainRef = useRef(null);

  const [currentView, setCurrentView] = useState('overview'); // 'overview' | 'assistant' | 'performance' | 'knowledge' | 'privacy' | 'terms'
  const [docCount, setDocCount] = useState(null);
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
      const animation = animatePageEntrance(mainRef.current);
      return () => animation?.revert();
    }
  }, [currentView]);

  const handleSaveDomain = (newDomain) => {
    setCurrentDomain(newDomain);
    localStorage.setItem('legal_rag_custom_domain', newDomain);
  };

  useEffect(() => {
    const request = new AbortController();
    // Without the server the count is left out; the pages that need it show their own message.
    listDocuments(request.signal).then((docs) => setDocCount(docs.length), () => {});
    return () => request.abort();
  }, []);

  const handleSelectQueryFromHero = (queryText) => {
    setSelectedScenarioQuery(queryText);
    navigateTo('assistant');
  };

  const headerRef = useRef(null);
  useLenisScroll(useCallback(({ scroll }) => {
    if (headerRef.current) headerRef.current.dataset.scrolled = String(scroll > 8);
  }, []));

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (e) => { if (e.key === 'Escape') setMobileMenuOpen(false); };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) setMobileMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', closeOnEscape);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a data-noprint="true" href="#main-content" className="lexora-skip">Skip to main content</a>
      <header ref={headerRef} className="lexora-header">
        <div className="lexora-header-inner">
          <button type="button" onClick={() => navigateTo('overview')} className="lexora-brand" aria-label="Lexora home"><span className="lexora-brand-mark" aria-hidden="true" />Lexora</button>
          <PrimaryNav currentView={currentView} onNavigate={navigateTo} />
          <div className="col-start-3 justify-self-end flex items-center -mr-3">
            <button type="button" className="lexora-icon-button" onClick={() => setIsCommandPaletteOpen(true)} aria-label="Open shortcuts (Ctrl+K)"><Search className="w-[1.15rem] h-[1.15rem]" strokeWidth={1.75} aria-hidden="true" /></button>
            <button type="button" className="lexora-icon-button" onClick={toggleTheme} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>{isDark ? <Sun className="w-[1.15rem] h-[1.15rem]" strokeWidth={1.75} aria-hidden="true" /> : <Moon className="w-[1.15rem] h-[1.15rem]" strokeWidth={1.75} aria-hidden="true" />}</button>
            <button type="button" className="lexora-icon-button lexora-menu-toggle" onClick={() => setMobileMenuOpen((open) => !open)} aria-expanded={mobileMenuOpen} aria-controls="mobile-nav" aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}>{mobileMenuOpen ? <X className="w-5 h-5" strokeWidth={1.75} /> : <Menu className="w-5 h-5" strokeWidth={1.75} />}</button>
          </div>
        </div>
        {mobileMenuOpen && (
          <nav id="mobile-nav" aria-label="Mobile navigation" className="lexora-mobile-nav" data-lenis-prevent>
            {MOBILE_ITEMS.map((item, i) => (
              <button key={item.id} type="button" style={{ '--i': i }} onClick={() => navigateTo(item.id)} aria-current={currentView === item.id ? 'page' : undefined}>{item.label}</button>
            ))}
          </nav>
        )}
      </header>
      <main id="main-content" tabIndex={-1} ref={mainRef} className="flex-1 min-w-0">
        <Suspense fallback={<div role="status" className="p-12 text-center">Opening page…</div>}>
          {currentView === 'overview' && <HeroConsole onSelectQuery={handleSelectQueryFromHero} onNavigateToView={navigateTo} activeDocCount={docCount} />}
          {currentView === 'assistant' && <AssistantView selectedScenarioQuery={selectedScenarioQuery} onClearSelectedQuery={() => setSelectedScenarioQuery('')} />}
          {currentView === 'performance' && <PerformanceSection onAsk={() => navigateTo('assistant')} />}
          {currentView === 'knowledge' && <KnowledgeBaseView onCountChange={setDocCount} />}
          {currentView === 'privacy' && <PrivacyPolicyView />}
          {currentView === 'terms' && <TermsView />}
        </Suspense>
      </main>
      <footer className="lexora-footer">
        <div className="lexora-wrap">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            <p className="text-sm text-[var(--text-muted)] max-w-[34rem]">Lexora gives automated guidance based on the legal documents it retrieves. It does not provide legal representation. Review important decisions with a qualified professional.</p>
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-7">
              {FOOTER_ITEMS.map((item) => <button key={item.id} type="button" onClick={() => navigateTo(item.id)} className="lexora-nav-link">{item.label}</button>)}
              <button type="button" className="lexora-nav-link" onClick={() => setIsDomainModalOpen(true)} aria-label={`Domain settings (${currentDomain})`}>Domain settings</button>
            </nav>
          </div>
        </div>
      </footer>
      <DomainSettingsModal isOpen={isDomainModalOpen} onClose={() => setIsDomainModalOpen(false)} currentDomain={currentDomain} onSaveDomain={handleSaveDomain} />
      <CommandPalette isOpen={isCommandPaletteOpen} onOpen={() => setIsCommandPaletteOpen(true)} onClose={() => setIsCommandPaletteOpen(false)} onSelectScenario={handleSelectQueryFromHero} onNavigate={navigateTo} docCount={docCount} />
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
