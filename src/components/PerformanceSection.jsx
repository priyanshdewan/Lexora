import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from './ui/Button.jsx';
import { useLenisScroll } from './smooth/LenisProvider.jsx';

const STEPS = [
  {
    title: 'It reads your question',
    body: 'Lexora picks out the kind of dispute, what you want to achieve and the facts you have given.'
  },
  {
    title: 'It searches the legal library',
    body: 'Your words are matched against the sections stored in Legal sources, including any you have added yourself.'
  },
  {
    title: 'It puts the strongest authority first',
    body: 'An act of Parliament outranks a rule, and a rule outranks a guideline. Results are ordered that way.'
  },
  {
    title: 'It looks for contradictions',
    body: 'If two sources appear to disagree about a deadline or a requirement, you see both instead of a guess.'
  },
  {
    title: 'It writes your guidance',
    body: 'You get the steps, fees, deadlines, a document checklist and a draft notice, each tied to its source.'
  }
];

const TIERS = [
  { name: 'Acts of Parliament', detail: 'The law itself. Nothing below can override it.' },
  { name: 'Rules and regulations', detail: 'How an act is carried out, set by central or state government.' },
  { name: 'Gazette notifications', detail: 'Official orders and circulars published by ministries.' },
  { name: 'Procedural guidelines', detail: 'How regulators and departments handle matters day to day.' },
  { name: 'Official forms', detail: 'The prescribed forms and affidavits you file.' },
  { name: 'Court rules and judgments', detail: 'Practice directions from the High Courts and other forums.' }
];

export const PerformanceSection = ({ onAsk }) => {
  const threadRef = useRef(null);
  const lineRef = useRef(null);
  const [openTier, setOpenTier] = useState(0);

  const draw = useCallback(() => {
    if (!threadRef.current || !lineRef.current) return;
    const rect = threadRef.current.getBoundingClientRect();
    const progress = (window.innerHeight * 0.6 - rect.top) / rect.height;
    lineRef.current.style.transform = `scaleY(${Math.min(1, Math.max(0, progress))})`;
  }, []);

  useLenisScroll(draw);
  useEffect(draw, [draw]);

  return (
    <div className="lexora-wrap pt-16 sm:pt-24" style={{ paddingBottom: 'var(--space-section)' }}>
      <h1 className="lexora-display max-w-[12em]">How an answer is put together</h1>
      <p className="lexora-lede mt-7" style={{ marginBottom: 'clamp(4rem, 9vw, 8rem)' }}>
        Five things happen between your question and your guidance. You can check the source behind each result.
      </p>

      <div ref={threadRef} className="thread">
        <div className="thread-line" aria-hidden="true"><i ref={lineRef} /></div>
        <ol>
          {STEPS.map((step) => (
            <li key={step.title} className="thread-step">
              <h2 className="text-[clamp(1.6rem,2.8vw,2.25rem)] leading-[1.12] tracking-[-.035em]">{step.title}</h2>
              <p className="lexora-lede">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>

      <section aria-labelledby="tiers-title" className="grid lg:grid-cols-2 gap-12 lg:gap-24" style={{ paddingTop: 'var(--space-section)' }}>
        <div>
          <h2 id="tiers-title" className="lexora-display">Which source wins</h2>
          <p className="lexora-lede mt-7">Every source belongs to one of six tiers. When several apply, the higher tier is shown first.</p>
        </div>
        <ol className="space-y-2">
          {TIERS.map((tier, i) => (
            <li key={tier.name} style={{ paddingRight: `${i * 6}%` }}>
              <button type="button" className="tier" aria-expanded={openTier === i} onClick={() => setOpenTier(i)}>
                <span className="flex justify-between gap-4 text-lg"><span>{tier.name}</span><span className="tabular-nums opacity-70">{i + 1}</span></span>
                <span className="tier-detail"><span><span className="block pt-2">{tier.detail}</span></span></span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="limits-title" className="grid lg:grid-cols-2 gap-12 lg:gap-24" style={{ paddingTop: 'var(--space-section)' }}>
        <h2 id="limits-title" className="lexora-display">When it can’t be sure, it says so</h2>
        <div>
          <p className="lexora-lede">If the library has nothing that covers your question, Lexora does not fill the gap. You see this instead:</p>
          <p className="my-8 pl-6 border-l-2 border-[var(--tape)] text-xl leading-relaxed">
            I could not find sufficient information in the provided legal documents to verify this requirement.
          </p>
          <Button size="lg" onClick={onAsk}>Ask a question</Button>
        </div>
      </section>
    </div>
  );
};
