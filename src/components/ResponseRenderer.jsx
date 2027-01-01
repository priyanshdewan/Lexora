import React from 'react';
import { MagicButton } from './magic/index.js';
import { ActionPlan, DocumentChecklist } from './DocumentChecklist.jsx';

const Section = ({ num, title, children }) => (
  <section className="dossier-section">
    <span className="dossier-number" aria-hidden="true">{num}</span>
    <h3>{title}</h3>
    <div className="dossier-body">{children}</div>
  </section>
);

const Fact = ({ label, due = false, children }) => (
  <div>
    <dt className="text-[var(--text-muted)]">{label}</dt>
    <dd className={due ? 'text-[var(--status-warning)] font-medium' : undefined}>{children}</dd>
  </div>
);

export const ResponseRenderer = ({ responseData, onOpenNoticeDraft, checkedDocs, onToggleDoc }) => {
  if (!responseData) return null;
  const { conflicts, procedureSteps, documentChecklist, missingInfo, risks, sources, safetyClassification } = responseData;
  const isFallback = responseData.isInsufficient;

  return (
    <div>
      {conflicts?.length > 0 && (
        <div role="alert" className="mb-8 p-5 rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]">
          <p className="font-medium text-[var(--status-warning)]">Some of these sources may disagree</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Follow the source with the higher tier, and confirm with the office where you file.</p>
          <details className="mt-3 text-sm text-[var(--text-secondary)]">
            <summary className="cursor-pointer font-medium w-fit">
              {conflicts.length === 1 ? 'See the difference' : `See all ${conflicts.length} differences`}
            </summary>
            {conflicts.map((conflict, idx) => (
              <div key={idx} className="mt-4 pt-4 space-y-1 border-t border-[var(--status-warning-border)]">
                <p>{conflict.issue}</p>
                <p>Compared: {conflict.sourceA} and {conflict.sourceB}</p>
                <p>What to do: {conflict.recommendation}</p>
              </div>
            ))}
          </details>
        </div>
      )}

      {isFallback && (
        <div className="pl-6 mb-8 border-l-2 border-[var(--tape)]">
          <p className="text-xl">I could not find sufficient information in the provided legal documents to verify this requirement.</p>
          <p className="mt-3 text-[var(--text-muted)]">Add the act, rule or circular that applies under Legal sources, then ask again.</p>
        </div>
      )}

      {responseData.rawText && !isFallback && <div className="mb-8 whitespace-pre-wrap">{responseData.rawText}</div>}

      {responseData.understanding && (
        <Section num={1} title="Your situation"><p className="text-[var(--text-secondary)]">{responseData.understanding}</p></Section>
      )}

      {responseData.applicableProcess && (
        <Section num={2} title="The legal process that applies"><p className="text-[var(--text-secondary)]">{responseData.applicableProcess}</p></Section>
      )}

      {procedureSteps?.length > 0 && (
        <Section num={3} title="What to do, step by step">
          <ol className="space-y-10 mt-3">
            {procedureSteps.map((step) => (
              <li key={step.stepNumber} className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7">
                <p className="text-sm text-[var(--text-muted)]">Step {step.stepNumber}</p>
                <h4 className="text-xl leading-snug font-medium mt-1">{step.action}</h4>
                <p className="mt-3">{step.whatYouNeedToDo}</p>
                <p className="mt-2 text-[var(--text-muted)]">{step.whyRequired}</p>
                <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4 mt-6 pt-5 border-t border-[var(--border-subtle)] text-sm">
                  <Fact label="Deadline" due>{step.deadline}</Fact>
                  <Fact label="Where">{step.whereToSubmit}</Fact>
                  <Fact label="Fee">{step.fees}</Fact>
                  <Fact label="Bring">{step.documentsRequired}</Fact>
                  <Fact label="What happens next">{step.expectedNextStep}</Fact>
                  <Fact label="Source">{step.source}</Fact>
                </dl>
                {onOpenNoticeDraft && (step.action.toLowerCase().includes('notice') || step.stepNumber === 1) && (
                  <MagicButton variant="outline" size="sm" className="mt-6" onClick={onOpenNoticeDraft}>Draft the notice</MagicButton>
                )}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {documentChecklist?.length > 0 && (
        <Section num={4} title="Papers to gather"><DocumentChecklist documents={documentChecklist} checked={checkedDocs} onToggle={onToggleDoc} /></Section>
      )}

      {responseData.authoritiesPortals && (
        <Section num={5} title="Where to go"><p className="text-[var(--text-secondary)]">{responseData.authoritiesPortals}</p></Section>
      )}

      {responseData.feesAndDeadlines && (
        <Section num={6} title="Fees and deadlines"><p className="text-[var(--text-secondary)]">{responseData.feesAndDeadlines}</p></Section>
      )}

      {responseData.actionPlan && (
        <Section num={7} title="What to do and when"><ActionPlan plan={responseData.actionPlan} /></Section>
      )}

      {missingInfo?.length > 0 && (
        <Section num={8} title="Details still missing">
          <ul className="space-y-4">
            {missingInfo.map((item, idx) => (
              <li key={idx}><p className="font-medium">{item.item}</p><p className="text-sm text-[var(--text-muted)]">{item.whyItMatters}</p></li>
            ))}
          </ul>
        </Section>
      )}

      {risks?.length > 0 && (
        <Section num={9} title="Risks to keep in mind">
          <ul className="space-y-3">
            {risks.map((risk, idx) => <li key={idx} className="pl-4 border-l-2 border-[var(--tape)]">{risk}</li>)}
          </ul>
        </Section>
      )}

      {sources?.length > 0 && (
        <Section num={10} title="Sources">
          <ul className="space-y-6">
            {sources.map((src, idx) => (
              <li key={idx}>
                <p className="font-medium">{src.documentTitle}</p>
                <p className="text-sm text-[var(--text-muted)]">{src.sectionNumber}{src.clause ? ` (${src.clause})` : ''}, page {src.pageNumber}. Tier {src.tier}. {src.authority}</p>
                <p className="mt-2 font-serif line-clamp-2 text-[var(--text-secondary)]">{src.content}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {safetyClassification && (
        <section className="grid md:grid-cols-3 gap-8 pt-10 border-t border-[var(--border-subtle)] text-sm" aria-label="How far to rely on this">
          {[
            ['From your documents', safetyClassification.documentBased],
            ['General guidance', safetyClassification.generalGuidance],
            ['When to see a lawyer', safetyClassification.professionalLegalAdvice]
          ].map(([title, body]) => (
            <div key={title}><h4 className="font-medium mb-1">{title}</h4><p className="text-[var(--text-muted)]">{body}</p></div>
          ))}
        </section>
      )}
    </div>
  );
};
