import React, { useState, useRef, useEffect } from 'react';
import { Copy, Check } from 'lucide-react';
import { FIELDS, ResponseRenderer, formatDate } from './ResponseRenderer.jsx';
import { LegalNoticeDrafter } from './LegalNoticeDrafter.jsx';
import { MagicButton } from './magic/index.js';
import { Tabs } from './ui/Tabs.jsx';
import { DossierSkeleton } from './ui/Card.jsx';
import { useLenisControls } from './smooth/LenisProvider.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { animatePanelEntrance } from '../utils/motion.js';
import { SourceFacts } from './SourceFacts.jsx';

const buildReport = (d) => {
  const block = (title, lines) => (lines.length ? `${title}\n${lines.join('\n')}\n\n` : '');
  if (d.isInsufficient) {
    return 'I could not find sufficient information in the provided legal documents to verify this requirement.\n\n'
      + block('Why', d.verification.abstentionReason ? [d.verification.abstentionReason] : [])
      + block('Good to know', d.notes.map((n) => `- ${n}`));
  }
  return `WHAT THE LAW SAYS\n${d.matchedProvision}\nLaw in force on ${formatDate(d.asOf)}${d.state ? `, for ${d.state}` : ''}\n\n`
    + FIELDS.map((f) => block(f.title, d.claims.filter((c) => c.field === f.id).map((c) =>
      `- ${c.text !== c.quote ? `${c.text}\n  ` : ''}"${c.context ? `${c.context} ` : ''}${c.quote}"\n  (${c.documentTitle}, ${c.sectionNumber}, page ${c.pageNumber}${c.provenance === 'official' ? '' : ', added by a user, not checked'})`
    ))).join('')
    + block('Sources that disagree', d.conflicts.map((c) => `- ${c.issue}\n  ${c.sourceA}: "${c.quoteA}"\n  ${c.sourceB}: "${c.quoteB}"\n  ${c.note}`))
    + block('Keep in mind', d.notes.map((n) => `- ${n}`))
    + block('Details that would help', d.missingInfo.map((m) => `- ${m.item}: ${m.whyItMatters}`))
    + block('Sources', d.sources.map((s) => `- ${s.documentTitle}, ${s.sectionNumber}, page ${s.pageNumber}${s.sourceUrl ? `, ${s.sourceUrl}` : ''}`))
    + 'This is not legal advice.';
};

export const DossierPane = ({ dossier, isLoading }) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('dossier');
  const [openSource, setOpenSource] = useState(null);
  const [copied, setCopied] = useState(false);
  const tabBodyRef = useRef(null);
  const paneRef = useRef(null);
  const { scrollTo } = useLenisControls();

  useEffect(() => {
    setActiveTab('dossier');
    setOpenSource(null);
  }, [dossier]);

  useEffect(() => {
    if (tabBodyRef.current) {
      const animation = animatePanelEntrance(tabBodyRef.current, { yOffset: 14, scaleFrom: 1, duration: 600 });
      return () => animation?.revert();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'statutes' && openSource) scrollTo(document.getElementById(`used-${openSource}`), { offset: -140, immediate: true });
  }, [activeTab, openSource, scrollTo]);

  if (isLoading) return <DossierSkeleton />;
  if (!dossier) return null;

  // Tabs stay in view while reading, so start each newly opened tab from its top.
  const openTab = (id) => {
    setOpenSource(null);
    setActiveTab(id);
    const top = paneRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) scrollTo(paneRef.current, { offset: -72, immediate: true });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildReport(dossier));
      setCopied(true);
      showToast({ variant: 'success', title: 'Report copied', message: 'The full report is on your clipboard.' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({ variant: 'error', title: 'Could not copy', message: 'Open Plain text and copy it from there.' });
    }
  };

  const answered = !dossier.isInsufficient;
  const tabs = [
    { id: 'dossier', label: 'Guidance' },
    ...(answered ? [{ id: 'statutes', label: 'Sources', badge: dossier.sources.length }, { id: 'notice', label: 'Notice template' }] : []),
    { id: 'export', label: 'Plain text' }
  ];

  return (
    <div ref={paneRef}>
      <div className="guidance-tabs" data-noprint="true">
        <div className="min-w-0 flex-1">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={openTab} ariaLabel="Guidance sections" />
        </div>
        <MagicButton variant="secondary" size="sm" icon={copied ? Check : Copy} onClick={handleCopy} className="shrink-0" aria-label={copied ? 'Report copied' : 'Copy report'}>
          <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy report'}</span>
        </MagicButton>
      </div>

      <div
        ref={tabBodyRef}
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        tabIndex={0}
        className="lexora-reading pt-8"
      >
        {activeTab === 'dossier' && (
          <ResponseRenderer
            dossier={dossier}
            onOpenNoticeDraft={() => openTab('notice')}
            onOpenSource={(id) => { setOpenSource(id); setActiveTab('statutes'); }}
          />
        )}

        {activeTab === 'notice' && <LegalNoticeDrafter dossier={dossier} />}

        {activeTab === 'statutes' && (
          <div>
            <h3 className="text-2xl font-medium">Sources used</h3>
            <p className="text-[var(--text-muted)] mt-2 mb-8">The full text of each section the quotes come from.</p>
            {dossier.sources.map((src) => (
              <article key={src.chunkId} id={`used-${src.chunkId}`} className="py-8 border-t border-[var(--border-subtle)] space-y-4">
                <div>
                  <h4 className="text-lg font-medium">{src.documentTitle}, {src.sectionNumber}</h4>
                  <p className="text-sm text-[var(--text-muted)]">{src.sectionTitle ? `${src.sectionTitle}. ` : ''}Page {src.pageNumber}. {src.authority}</p>
                </div>
                <p className="font-serif text-lg leading-relaxed whitespace-pre-line">{src.content}</p>
                <SourceFacts source={src} />
              </article>
            ))}
          </div>
        )}

        {activeTab === 'export' && (
          <div>
            <h3 className="text-2xl font-medium mb-6">Plain text report</h3>
            <textarea
              readOnly
              data-lenis-prevent
              aria-label="Plain text report"
              rows={22}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 text-sm leading-relaxed text-[var(--text-primary)]"
              value={buildReport(dossier)}
            />
          </div>
        )}
      </div>
    </div>
  );
};
