import React, { useState, useRef, useEffect } from 'react';
import {
  CheckSquare,
  Square,
  BookOpen,
  Copy,
  Check,
  FileText,
  Download,
  Scale,
  ArrowRight,
  ShieldCheck,
  ListChecks
} from 'lucide-react';
import { ResponseRenderer } from './ResponseRenderer.jsx';
import { LegalNoticeDrafter } from './LegalNoticeDrafter.jsx';
import { MagicButton } from './magic/index.js';
import { Tabs } from './ui/Tabs.jsx';
import { Badge, Card, DossierSkeleton } from './ui/Card.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { animatePanelEntrance } from '../utils/motion.js';

export const DossierPane = ({ responseData, isLoading, onSelectScenario }) => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('dossier');
  const [checkedDocs, setCheckedDocs] = useState({});
  const [copied, setCopied] = useState(false);
  const tabBodyRef = useRef(null);

  useEffect(() => {
    setCheckedDocs({});
    setActiveTab('dossier');
  }, [responseData]);

  useEffect(() => {
    if (tabBodyRef.current) {
      const animation = animatePanelEntrance(tabBodyRef.current, { yOffset: 6, scaleFrom: 1, duration: 220 });
      return () => animation?.revert();
    }
  }, [activeTab]);

  if (isLoading) {
    return <DossierSkeleton />;
  }

  if (!responseData) {
    const starterPrompts = [
      {
        title: 'Consumer Product Defect (CPA 2019)',
        detail: 'District Commission jurisdiction, e-Daakhil filing & 2-year limitation.',
        query:
          'What is the limitation period and procedure for filing a consumer complaint under Section 35 of the Consumer Protection Act 2019?'
      },
      {
        title: 'Cheque Dishonour Notice (NI Act S.138)',
        detail: 'Mandatory 30-day demand notice, 15-day cure window & complaint timeline.',
        query:
          'Received a bounced cheque of 4,50,000 INR. What is the statutory notice period and jurisdiction under Section 138 of Negotiable Instruments Act?'
      },
      {
        title: 'Commercial Lease Termination (TPA S.106)',
        detail: '15-day notice to quit, RPAD service rules & civil eviction procedure.',
        query:
          'How do I serve a lawful Section 106 notice to terminate a monthly commercial tenancy and seek possession under the Transfer of Property Act?'
      }
    ];

    return (
      <Card className="h-full overflow-y-auto p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-6 max-w-2xl mx-auto w-full my-auto">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] text-[var(--accent-primary)] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                A clearer next step starts here
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Describe your situation to see practical steps, supporting sources, a document checklist, and an editable notice draft.
              </p>
            </div>
          </div>

          {/* What you receive */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3.5 space-y-1">
              <ListChecks className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <div className="font-semibold text-[var(--text-primary)]">10-Step Protocol</div>
              <p className="text-[var(--text-muted)] leading-relaxed">
                Filing registries, statutory fees, and limitation deadlines.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3.5 space-y-1">
              <ShieldCheck className="w-4 h-4 text-[var(--status-success)]" aria-hidden="true" />
              <div className="font-semibold text-[var(--text-primary)]">Source Grounding</div>
              <p className="text-[var(--text-muted)] leading-relaxed">
                Exact Act, section, clause, and page citations from corpus.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3.5 space-y-1">
              <Scale className="w-4 h-4 text-[var(--status-warning)]" aria-hidden="true" />
              <div className="font-semibold text-[var(--text-primary)]">Pleading Drafter</div>
              <p className="text-[var(--text-muted)] leading-relaxed">
                Customizable A4 demand notice ready for print or PDF export.
              </p>
            </div>
          </div>

          {/* Starter Prompts */}
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
              Quick-Start Statutory Prompts
            </span>
            <div className="space-y-2">
              {starterPrompts.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onSelectScenario?.(item.query)}
                  className="w-full text-left p-3.5 rounded-lg border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-subtle)] transition-all flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      {item.title}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] truncate">{item.detail}</div>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>
    );
  }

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
      text += `[Step ${s.stepNumber}] ${s.action}\n- Action: ${s.whatYouNeedToDo}\n- Purpose: ${s.whyRequired}\n- Where to submit: ${s.whereToSubmit}\n- Fee: ${s.fees}\n- Deadline: ${s.deadline}\n- Source: ${s.source}\n\n`;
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
        title: 'Memorandum Copied',
        message: 'Full 10-section procedural dossier copied to clipboard.'
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        variant: 'error',
        title: 'Clipboard Unavailable',
        message: 'Could not copy automatically. Switch to Plain Memo to copy manually.'
      });
    }
  };

  const dossierTabs = [
    { id: 'dossier', label: '10-Step Dossier', icon: FileText },
    { id: 'notice', label: 'Draft Notice', icon: Scale },
    {
      id: 'checklist',
      label: 'Checklist',
      icon: CheckSquare,
      badge: checklistCount > 0 ? `${checkedCount}/${checklistCount}` : null
    },
    {
      id: 'statutes',
      label: 'Sources',
      icon: BookOpen,
      badge: responseData.sources ? responseData.sources.length : 0
    },
    { id: 'export', label: 'Plain Memo', icon: Download }
  ];

  return (
    <Card className="flex flex-col h-full overflow-hidden">
      {/* Dossier Tabs Bar */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="min-w-0 flex-1">
          <Tabs
            tabs={dossierTabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            ariaLabel="Dossier sections"
          />
        </div>

        <MagicButton
          variant="secondary"
          size="sm"
          icon={copied ? Check : Copy}
          onClick={handleCopyMemo}
          className="shrink-0"
        >
          {copied ? 'Copied' : 'Copy Report'}
        </MagicButton>
      </div>

      {/* Active Tab Panel */}
      <div
        ref={tabBodyRef}
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        data-lenis-prevent tabIndex={0} className="lexora-reading flex-1 overflow-y-auto p-5 sm:p-7"
      >
        {activeTab === 'dossier' && (
          <ResponseRenderer
            responseData={responseData}
            onOpenNoticeDraft={() => setActiveTab('notice')}
          />
        )}

        {activeTab === 'notice' && <LegalNoticeDrafter responseData={responseData} />}

        {activeTab === 'checklist' && (
          <div className="space-y-6">
            {/* Readiness Progress */}
            <Card className="p-4 space-y-2.5 bg-[var(--bg-surface-subtle)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Document Readiness Score
                </span>
                <span className="font-mono text-[var(--status-success)] font-bold">
                  {checklistCount > 0 ? Math.round((checkedCount / checklistCount) * 100) : 0}% Complete
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={checklistCount > 0 ? Math.round((checkedCount / checklistCount) * 100) : 0}
                aria-valuemin={0}
                aria-valuemax={100}
                className="w-full h-2 rounded-sm overflow-hidden bg-[var(--border-subtle)]"
              >
                <div
                  className="bg-emerald-600 dark:bg-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${checklistCount > 0 ? (checkedCount / checklistCount) * 100 : 0}%` }}
                />
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Check off documents as they are collated, certified, or notarized.
              </p>
            </Card>

            {/* Accessible Document Checklist */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Required Statutory Documents
              </h3>
              {responseData.documentChecklist?.map((doc, idx) => {
                const isChecked = !!checkedDocs[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-pressed={isChecked}
                    onClick={() => toggleDoc(idx)}
                    className={`w-full text-left cursor-pointer border rounded-lg p-3.5 transition-colors flex items-start gap-3 ${
                      isChecked
                        ? 'bg-[var(--status-success-bg)] border-[var(--status-success-border)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0" aria-hidden="true">
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-[var(--status-success)]" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--text-muted)]" />
                      )}
                    </span>
                    <div className="flex-1 text-xs space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`font-semibold ${
                            isChecked
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {doc.name}
                        </span>
                        <Badge variant="neutral">{doc.requiredType}</Badge>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        <strong>Purpose:</strong> {doc.why}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        <strong>Submit To:</strong> {doc.submitTo}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Chronological Action Plan */}
            <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Chronological Execution Plan
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {[
                  { title: 'Today', items: responseData.actionPlan?.today },
                  { title: 'After Submission', items: responseData.actionPlan?.afterSubmission },
                  { title: 'Before Deadline', items: responseData.actionPlan?.beforeDeadline }
                ].map((group) => (
                  <Card key={group.title} className="p-3.5 space-y-2 bg-[var(--bg-surface-subtle)]">
                    <span className="font-semibold text-xs block border-b border-[var(--border-subtle)] pb-1.5 text-[var(--text-primary)]">
                      {group.title}
                    </span>
                    <ul className="space-y-1.5 list-disc list-inside text-[var(--text-secondary)]">
                      {group.items?.map((t, i) => (
                        <li key={i} className="leading-relaxed">
                          {t}
                        </li>
                      ))}
                    </ul>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'statutes' && (
          <div className="space-y-4">
            <Card className="p-3.5 text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-subtle)]">
              Retrieved statutory chunks prioritizing: Tier 1 Statutes &gt; Tier 2 Rules &gt; Tier 3 Notifications &gt; Tier 4 Guidelines.
            </Card>

            <div className="space-y-3">
              {responseData.sources?.map((src, idx) => (
                <Card key={idx} className="p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                    <span className="font-semibold text-sm text-[var(--text-primary)]">
                      {src.documentTitle}
                    </span>
                    <Badge variant="accent">Tier {src.tier} Priority</Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-[var(--text-muted)]">
                    <div>
                      <strong className="text-[var(--text-secondary)]">Section:</strong> {src.sectionNumber}
                    </div>
                    <div>
                      <strong className="text-[var(--text-secondary)]">Clause:</strong> {src.clause || 'General'}
                    </div>
                    <div>
                      <strong className="text-[var(--text-secondary)]">Page:</strong> {src.pageNumber}
                    </div>
                    <div>
                      <strong className="text-[var(--text-secondary)]">Authority:</strong> {src.authority}
                    </div>
                  </div>

                  <blockquote className="border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3 rounded-md leading-relaxed text-[var(--text-primary)]">
                    "{src.content}"
                  </blockquote>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                    <span className="text-[var(--text-secondary)]">
                      <strong>Fee:</strong> {src.fees}
                    </span>
                    <span className="text-[var(--status-warning)] font-medium">
                      <strong>Deadline:</strong> {src.deadlines}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>Formatted Plain Text Memorandum</span>
              <MagicButton
                variant="secondary"
                size="sm"
                icon={copied ? Check : Copy}
                onClick={handleCopyMemo}
              >
                {copied ? 'Copied' : 'Copy to Clipboard'}
              </MagicButton>
            </div>
            <textarea
              readOnly
              aria-label="Plain text procedural memorandum"
              rows={20}
              className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] p-4 text-xs font-mono leading-relaxed text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              value={buildPlainMemo()}
            />
          </div>
        )}
      </div>
    </Card>
  );
};
