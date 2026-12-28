import React, { useState } from 'react';
import {
  CheckSquare,
  Square,
  AlertTriangle,
  Copy,
  Check,
  FileCheck2,
  HelpCircle,
  ShieldAlert,
  Scale
} from 'lucide-react';
import { MagicBox, MagicButton } from './magic/index.js';
import { Badge, Card } from './ui/Card.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const ResponseRenderer = ({ responseData, onOpenNoticeDraft }) => {
  const { showToast } = useToast();
  const [checkedDocs, setCheckedDocs] = useState({});
  const [copied, setCopied] = useState(false);

  if (!responseData) return null;

  const toggleDoc = (index) => {
    setCheckedDocs((prev) => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const isFallback = responseData.isInsufficient;

  const handleCopy = async () => {
    let fullText = 'LEXORA: PROCEDURAL LEGAL GUIDANCE REPORT\n\n';
    fullText += `1. UNDERSTANDING YOUR SITUATION:\n${responseData.understanding}\n\n`;
    fullText += `2. APPLICABLE LEGAL PROCESS:\n${responseData.applicableProcess}\n\n`;
    fullText += '3. STEP-BY-STEP PROCEDURE:\n';
    responseData.procedureSteps?.forEach((step) => {
      fullText += `Step ${step.stepNumber}: ${step.action}\n`;
      fullText += `What you need to do: ${step.whatYouNeedToDo}\n`;
      fullText += `Why it is required: ${step.whyRequired}\n`;
      fullText += `Documents required: ${step.documentsRequired}\n`;
      fullText += `Where to submit: ${step.whereToSubmit}\n`;
      fullText += `Fees: ${step.fees}\n`;
      fullText += `Expected next step: ${step.expectedNextStep}\n`;
      fullText += `Deadline: ${step.deadline}\n`;
      fullText += `Source: ${step.source}\n\n`;
    });
    fullText += '4. REQUIRED DOCUMENTS:\n';
    responseData.documentChecklist?.forEach((doc) => {
      fullText += `[ ] ${doc.name} (${doc.requiredType}) - Why: ${doc.why} - Submit to: ${doc.submitTo}\n`;
    });
    fullText += `\n5. AUTHORITIES / OFFICES / PORTALS:\n${responseData.authoritiesPortals}\n\n`;
    fullText += `6. FEES AND DEADLINES:\n${responseData.feesAndDeadlines}\n\n`;
    fullText += '7. WHAT YOU SHOULD DO NOW:\n';
    fullText += 'Today:\n' + (responseData.actionPlan?.today?.map((t) => `- ${t}`).join('\n') || '') + '\n';
    fullText += 'After submission:\n' + (responseData.actionPlan?.afterSubmission?.map((t) => `- ${t}`).join('\n') || '') + '\n';
    fullText += 'Before deadline:\n' + (responseData.actionPlan?.beforeDeadline?.map((t) => `- ${t}`).join('\n') || '') + '\n\n';
    fullText += '8. MISSING INFORMATION:\n' + (responseData.missingInfo?.map((m) => `- ${m.item}: ${m.whyItMatters}`).join('\n') || '') + '\n\n';
    fullText += '9. RISKS / IMPORTANT CONSIDERATIONS:\n' + (responseData.risks?.map((r) => `- ${r}`).join('\n') || '') + '\n\n';
    fullText += '10. SOURCES:\n' + (responseData.sources?.map((s) => `- ${s.documentTitle}, ${s.sectionNumber}, Page ${s.pageNumber}`).join('\n') || '');

    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      showToast({
        variant: 'success',
        title: 'Report Copied',
        message: '10-section procedural dossier copied to clipboard.'
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({ variant: 'error', title: 'Copy Failed', message: 'Clipboard access was denied.' });
    }
  };

  const SectionNumber = ({ num }) => (
    <span className="w-6 h-6 text-xs flex items-center justify-center rounded-md font-mono border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] shrink-0">
      {num}
    </span>
  );

  return (
    <div className="space-y-5 text-[var(--text-primary)]">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-[var(--border-subtle)] gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
          <FileCheck2 className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Procedural Dossier: 10-Section Specification</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenNoticeDraft && (
            <MagicButton variant="primary" size="sm" icon={Scale} onClick={onOpenNoticeDraft}>
              Draft Legal Notice
            </MagicButton>
          )}
          <MagicButton variant="secondary" size="sm" icon={copied ? Check : Copy} onClick={handleCopy}>
            {copied ? 'Dossier Copied' : 'Copy Full Report'}
          </MagicButton>
        </div>
      </div>

      {/* Conflict Detection Banner */}
      {responseData.conflicts && responseData.conflicts.length > 0 && (
        <Card
          role="alert"
          className="p-4 space-y-2 border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]"
        >
          <div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wider text-[var(--status-warning)]">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Statutory Conflict Identified Across Retrieved Sources</span>
          </div>
          {responseData.conflicts.map((conf, idx) => (
            <div key={idx} className="text-xs space-y-1 pl-6 text-[var(--text-secondary)]">
              <p>
                <strong>Conflict:</strong> {conf.issue}
              </p>
              <p>
                <strong>Compared Sources:</strong> {conf.sourceA} vs {conf.sourceB}
              </p>
              <p>
                <strong>Procedural Guidance:</strong> {conf.recommendation}
              </p>
            </div>
          ))}
        </Card>
      )}

      {/* Insufficient Evidence Fallback Notice */}
      {isFallback && (
        <Card className="p-6 text-center space-y-3 bg-[var(--bg-surface-subtle)]">
          <HelpCircle className="w-8 h-8 text-[var(--text-muted)] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            "I could not find sufficient information in the provided legal documents to verify this requirement."
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-lg mx-auto leading-relaxed">
            Lexora enforces strict hallucination prevention. Add the applicable statutory act, rule, or circular in the Corpus tab to generate grounded procedural guidance.
          </p>
        </Card>
      )}

      {/* Raw LLM Output */}
      {responseData.rawText && !isFallback && (
        <Card className="p-5 text-sm whitespace-pre-wrap font-sans leading-relaxed bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]">
          {responseData.rawText}
        </Card>
      )}

      {/* Section 1: Situation Analysis */}
      {responseData.understanding && (
        <Card as="section" className="p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={1} />
            <h3>Understanding Your Situation</h3>
          </div>
          <p className="text-sm pl-8 leading-relaxed text-[var(--text-secondary)]">
            {responseData.understanding}
          </p>
        </Card>
      )}

      {/* Section 2: Applicable Legal Process */}
      {responseData.applicableProcess && (
        <Card as="section" className="p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={2} />
            <h3>Applicable Legal Process</h3>
          </div>
          <div className="pl-8">
            <div className="inline-block border border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] font-medium px-3 py-1.5 rounded-md text-sm text-[var(--text-primary)]">
              {responseData.applicableProcess}
            </div>
          </div>
        </Card>
      )}

      {/* Section 3: Step-by-Step Procedure */}
      {responseData.procedureSteps && responseData.procedureSteps.length > 0 && (
        <Card as="section" className="p-5 space-y-4">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={3} />
            <h3>Step-by-Step Procedure</h3>
          </div>

          <div className="space-y-3.5 pl-0 sm:pl-8">
            {responseData.procedureSteps.map((step, idx) => (
              <MagicBox
                key={idx}
                className="border border-[var(--border-subtle)] rounded-lg p-4 space-y-3 bg-[var(--bg-surface-subtle)]"
              >
                <div className="flex flex-wrap items-center justify-between border-b border-[var(--border-subtle)] pb-2.5 gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">Step {step.stepNumber}</Badge>
                    <h4 className="font-semibold text-sm text-[var(--text-primary)]">{step.action}</h4>
                  </div>

                  {onOpenNoticeDraft &&
                    (step.action.toLowerCase().includes('notice') || step.stepNumber === 1) && (
                      <MagicButton variant="outline" size="sm" icon={Scale} onClick={onOpenNoticeDraft}>
                        Draft Notice for Step {step.stepNumber}
                      </MagicButton>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-[var(--text-muted)] font-medium block">What you need to do:</span>
                    <p className="leading-relaxed text-[var(--text-primary)]">{step.whatYouNeedToDo}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[var(--text-muted)] font-medium block">Why it is required:</span>
                    <p className="leading-relaxed text-[var(--text-secondary)]">{step.whyRequired}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-[var(--border-subtle)] text-xs">
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">Where to submit:</span>
                    <span className="text-[var(--text-primary)]">{step.whereToSubmit}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">Statutory Fee:</span>
                    <span className="text-[var(--text-primary)]">{step.fees}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">Prescribed Deadline:</span>
                    <span className="text-[var(--status-warning)] font-semibold">{step.deadline}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs p-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                  <span>
                    <strong>Next step:</strong> {step.expectedNextStep}
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">Source: {step.source}</span>
                </div>
              </MagicBox>
            ))}
          </div>
        </Card>
      )}

      {/* Section 4: Required Documents Checklist */}
      {responseData.documentChecklist && responseData.documentChecklist.length > 0 && (
        <Card as="section" className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 font-semibold text-sm">
              <SectionNumber num={4} />
              <h3>Required Documents Checklist</h3>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {Object.values(checkedDocs).filter(Boolean).length} of {responseData.documentChecklist.length} Prepared
            </span>
          </div>

          <div className="space-y-2.5 pl-0 sm:pl-8">
            {responseData.documentChecklist.map((doc, idx) => {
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
                      : 'bg-[var(--bg-surface-subtle)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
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
                      <strong>Filing Destination:</strong> {doc.submitTo}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* Section 5: Authorities, Offices & Portals */}
      {responseData.authoritiesPortals && (
        <Card as="section" className="p-5 space-y-2">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={5} />
            <h3>Authorities, Offices, and Portals</h3>
          </div>
          <p className="text-sm pl-8 leading-relaxed text-[var(--text-secondary)]">
            {responseData.authoritiesPortals}
          </p>
        </Card>
      )}

      {/* Section 6: Fees & Deadlines */}
      {responseData.feesAndDeadlines && (
        <Card as="section" className="p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={6} />
            <h3>Fees and Deadlines</h3>
          </div>
          <div className="ml-0 sm:ml-8 p-3.5 rounded-md text-xs leading-relaxed border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]">
            {responseData.feesAndDeadlines}
          </div>
        </Card>
      )}

      {/* Section 7: Action Plan */}
      {responseData.actionPlan && (
        <Card as="section" className="p-5 space-y-4">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={7} />
            <h3>What You Should Do Now (Action Plan)</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pl-0 sm:pl-8 text-xs">
            {[
              { label: 'Today', items: responseData.actionPlan.today },
              { label: 'After Submission', items: responseData.actionPlan.afterSubmission },
              { label: 'Before Deadline', items: responseData.actionPlan.beforeDeadline }
            ].map((col) => (
              <div
                key={col.label}
                className="border border-[var(--border-subtle)] rounded-lg p-3.5 space-y-2 bg-[var(--bg-surface-subtle)]"
              >
                <span className="font-semibold uppercase tracking-wider text-[11px] block border-b border-[var(--border-subtle)] pb-1.5 text-[var(--text-primary)]">
                  {col.label}
                </span>
                <ul className="space-y-1.5 list-disc list-inside text-[var(--text-secondary)]">
                  {col.items?.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Section 8: Missing Information */}
      {responseData.missingInfo && responseData.missingInfo.length > 0 && (
        <Card as="section" className="p-5 space-y-3">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={8} />
            <h3>Missing Information</h3>
          </div>
          <div className="space-y-2 pl-0 sm:pl-8">
            {responseData.missingInfo.map((item, idx) => (
              <div
                key={idx}
                className="border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3 rounded-md text-xs space-y-0.5"
              >
                <span className="font-semibold block text-[var(--text-primary)]">{item.item}</span>
                <span className="text-[var(--text-muted)]">Why it matters: {item.whyItMatters}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Section 9: Risks & Considerations */}
      {responseData.risks && responseData.risks.length > 0 && (
        <Card as="section" className="p-5 space-y-3">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={9} />
            <h3>Risks and Important Considerations</h3>
          </div>
          <div className="pl-0 sm:pl-8 space-y-2">
            {responseData.risks.map((risk, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 text-xs p-3 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--text-primary)]"
              >
                <AlertTriangle className="w-4 h-4 text-[var(--status-warning)] shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed">{risk}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Section 10: Retrieved Sources */}
      {responseData.sources && responseData.sources.length > 0 && (
        <Card as="section" className="p-5 space-y-3">
          <div className="flex items-center gap-2.5 font-semibold text-sm">
            <SectionNumber num={10} />
            <h3>Retrieved Statutory Sources and Authority Hierarchy</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-0 sm:pl-8">
            {responseData.sources.map((src, idx) => (
              <div
                key={idx}
                className="border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] rounded-lg p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold line-clamp-1 text-[var(--text-primary)]">
                    {src.documentTitle}
                  </span>
                  <Badge variant="accent">Tier {src.tier}</Badge>
                </div>
                <div className="text-xs text-[var(--text-muted)] space-y-0.5">
                  <p>
                    <strong className="text-[var(--text-secondary)]">Section:</strong> {src.sectionNumber}{' '}
                    {src.clause ? `(${src.clause})` : ''}
                  </p>
                  <p>
                    <strong className="text-[var(--text-secondary)]">Page:</strong> {src.pageNumber} |{' '}
                    <strong className="text-[var(--text-secondary)]">Authority:</strong> {src.authority}
                  </p>
                </div>
                <p className="text-xs italic line-clamp-2 p-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                  "{src.content}"
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Legal Advice Safety Classification */}
      {responseData.safetyClassification && (
        <Card className="p-4 space-y-3 text-xs bg-[var(--bg-surface-subtle)]">
          <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-xs text-[var(--text-muted)]">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            <span>Legal Advice Safety Classification</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 rounded-md space-y-1">
              <span className="font-semibold block text-[var(--text-primary)]">Document-Based Information</span>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                {responseData.safetyClassification.documentBased}
              </p>
            </div>
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 rounded-md space-y-1">
              <span className="font-semibold block text-[var(--text-primary)]">General Guidance</span>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                {responseData.safetyClassification.generalGuidance}
              </p>
            </div>
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 rounded-md space-y-1">
              <span className="font-semibold block text-[var(--text-primary)]">Professional Legal Advice</span>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                {responseData.safetyClassification.professionalLegalAdvice}
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
