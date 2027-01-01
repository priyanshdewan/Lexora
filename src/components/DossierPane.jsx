import React, { useState, useRef, useEffect } from 'react';
import { Copy, Check } from 'lucide-react';
import { ResponseRenderer } from './ResponseRenderer.jsx';
import { LegalNoticeDrafter } from './LegalNoticeDrafter.jsx';
import { MagicButton } from './magic/index.js';
import { Tabs } from './ui/Tabs.jsx';
import { DossierSkeleton } from './ui/Card.jsx';
import { ActionPlan, DocumentChecklist } from './DocumentChecklist.jsx';
import { useLenisControls } from './smooth/LenisProvider.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { animatePanelEntrance } from '../utils/motion.js';

export const DossierPane = ({ responseData, isLoading }) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('dossier');
  const [checkedDocs, setCheckedDocs] = useState({});
  const [copied, setCopied] = useState(false);
  const tabBodyRef = useRef(null);
  const paneRef = useRef(null);
  const { scrollTo } = useLenisControls();

  useEffect(() => {
    setCheckedDocs({});
    setActiveTab('dossier');
  }, [responseData]);

  useEffect(() => {
    if (tabBodyRef.current) {
      const animation = animatePanelEntrance(tabBodyRef.current, { yOffset: 14, scaleFrom: 1, duration: 600 });
      return () => animation?.revert();
    }
  }, [activeTab]);

  if (isLoading) {
    return <DossierSkeleton />;
  }

  if (!responseData) return null;

  // Tabs stay in view while reading, so start each newly opened tab from its top.
  const openTab = (id) => {
    setActiveTab(id);
    const top = paneRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) scrollTo(paneRef.current, { offset: -72, immediate: true });
  };

  const toggleDoc = (idx) => {
    setCheckedDocs((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const checklistCount = responseData.documentChecklist ? responseData.documentChecklist.length : 0;
  const checkedCount = Object.values(checkedDocs).filter(Boolean).length;

  const buildPlainMemo = () => {
    let text = 'PROCEDURAL LEGAL MEMORANDUM\n';
    text += '================================================\n\n';
    text += `1. SITUATION ANALYSIS:\n${responseData.understanding}\n\n`;
    text += `2. APPLICABLE LEGAL PROCESS:\n${responseData.applicableProcess}\n\n`;
    text += '3. CHRONOLOGICAL PROCEDURE:\n';
    responseData.procedureSteps?.forEach((s) => {
      text += `[Step ${s.stepNumber}] ${s.action}\n- Action: ${s.whatYouNeedToDo}\n- Purpose: ${s.whyRequired}\n- Documents: ${s.documentsRequired}\n- Where to submit: ${s.whereToSubmit}\n- Fee: ${s.fees}\n- Deadline: ${s.deadline}\n- Next: ${s.expectedNextStep}\n- Source: ${s.source}\n\n`;
    });
    text += '4. DOCUMENT CHECKLIST:\n';
    responseData.documentChecklist?.forEach((d) => {
      text += `[ ] ${d.name} (${d.requiredType}) - Purpose: ${d.why} - Submit to: ${d.submitTo}\n`;
    });
    text += `\n5. AUTHORITIES & PORTALS:\n${responseData.authoritiesPortals}\n\n`;
    text += `6. FEES & STATUTORY LIMITATIONS:\n${responseData.feesAndDeadlines}\n\n`;
    text += '7. ACTION PLAN:\n';
    text += 'Today:\n' + (responseData.actionPlan?.today?.map((t) => `- ${t}`).join('\n') || '') + '\n';
    text += 'After submission:\n' + (responseData.actionPlan?.afterSubmission?.map((t) => `- ${t}`).join('\n') || '') + '\n';
    text += 'Before deadline:\n' + (responseData.actionPlan?.beforeDeadline?.map((t) => `- ${t}`).join('\n') || '') + '\n\n';
    text += '8. MISSING FACTUAL INFORMATION:\n' + (responseData.missingInfo?.map((m) => `- ${m.item} (Reason: ${m.whyItMatters})`).join('\n') || '') + '\n\n';
    text += '9. RISKS & STATUTORY WARNINGS:\n' + (responseData.risks?.map((r) => `- ${r}`).join('\n') || '') + '\n\n';
    text += '10. CITATIONS & AUTHORITIES:\n' + (responseData.sources?.map((s) => `- ${s.documentTitle}, ${s.sectionNumber} (Page ${s.pageNumber})`).join('\n') || '');
    return text;
  };

  const handleCopyMemo = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainMemo());
      setCopied(true);
      showToast({
        variant: 'success',
        title: 'Report copied',
        message: 'The full report is on your clipboard.'
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        variant: 'error',
        title: 'Could not copy',
        message: 'Open Plain text and copy it from there.'
      });
    }
  };

  const readiness = checklistCount > 0 ? Math.round((checkedCount / checklistCount) * 100) : 0;

  const dossierTabs = [
    { id: 'dossier', label: 'Guidance' },
    { id: 'notice', label: 'Draft notice' },
    { id: 'checklist', label: 'Checklist', badge: checklistCount > 0 ? `${checkedCount}/${checklistCount}` : null },
    { id: 'statutes', label: 'Sources', badge: responseData.sources ? responseData.sources.length : 0 },
    { id: 'export', label: 'Plain text' }
  ];

  return (
    <div ref={paneRef}>
      <div className="guidance-tabs" data-noprint="true">
        <div className="min-w-0 flex-1">
          <Tabs tabs={dossierTabs} activeTab={activeTab} onChange={openTab} ariaLabel="Guidance sections" />
        </div>
        <MagicButton variant="secondary" size="sm" icon={copied ? Check : Copy} onClick={handleCopyMemo} className="shrink-0" aria-label={copied ? 'Report copied' : 'Copy report'}>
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
            responseData={responseData}
            onOpenNoticeDraft={() => openTab('notice')}
            checkedDocs={checkedDocs}
            onToggleDoc={toggleDoc}
          />
        )}

        {activeTab === 'notice' && <LegalNoticeDrafter responseData={responseData} />}

        {activeTab === 'checklist' && (
          <div className="space-y-12">
            <div>
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <h3 className="text-2xl font-medium">Papers to gather</h3>
                <span className="text-[var(--text-muted)] tabular-nums">{checkedCount} of {checklistCount} ready</span>
              </div>
              <div role="progressbar" aria-label="Papers ready" aria-valuenow={readiness} aria-valuemin={0} aria-valuemax={100} className="h-0.5 bg-[var(--border-subtle)] mb-4">
                <div className="h-full bg-[var(--accent-primary)] origin-left transition-transform duration-700 ease-[var(--ease-out)]" style={{ transform: `scaleX(${readiness / 100})` }} />
              </div>
              <DocumentChecklist documents={responseData.documentChecklist} checked={checkedDocs} onToggle={toggleDoc} />
            </div>
            <div>
              <h3 className="text-2xl font-medium mb-6">What to do and when</h3>
              <ActionPlan plan={responseData.actionPlan} />
            </div>
          </div>
        )}

        {activeTab === 'statutes' && (
          <div>
            <h3 className="text-2xl font-medium">Sources used</h3>
            <p className="text-[var(--text-muted)] mt-2 mb-8">The strongest authority comes first.</p>
            {responseData.sources?.map((src, idx) => (
              <article key={idx} className="py-8 border-t border-[var(--border-subtle)] space-y-4">
                <div>
                  <h4 className="text-lg font-medium">{src.documentTitle}</h4>
                  <p className="text-sm text-[var(--text-muted)]">
                    {src.sectionNumber}, {src.clause || 'General'}, page {src.pageNumber}. Tier {src.tier}. {src.authority}
                  </p>
                </div>
                <blockquote className="font-serif text-lg leading-relaxed">{src.content}</blockquote>
                <dl className="grid sm:grid-cols-2 gap-4 text-sm">
                  <div><dt className="text-[var(--text-muted)]">Fee</dt><dd>{src.fees}</dd></div>
                  <div><dt className="text-[var(--text-muted)]">Deadline</dt><dd className="text-[var(--status-warning)]">{src.deadlines}</dd></div>
                </dl>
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
              value={buildPlainMemo()}
            />
          </div>
        )}
      </div>
    </div>
  );
};
