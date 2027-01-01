import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AskBox } from './AskBox.jsx';
import { CaseFile } from './CaseFile.jsx';
import { useLenisControls, useLenisScroll } from './smooth/LenisProvider.jsx';
import { observeScrollReveal } from '../utils/motion.js';
import { INITIAL_CORPUS } from '../data/initialCorpus.js';
import { SITUATIONS } from '../data/situations.js';

const RTI_ACT = INITIAL_CORPUS.find((doc) => doc.id === 'doc-rti-act-2005');
const RTI_SECTION = RTI_ACT.sections[0];

const ReadAlong = ({ text }) => {
  const ref = useRef(null);
  const words = text.split(' ');

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const progress = (vh * 0.9 - rect.top) / (rect.height + vh * 0.3);
    [...el.children].forEach((word, i) => { word.dataset.read = String(progress >= (i + 1) / words.length); });
  }, [words.length]);

  useLenisScroll(update);
  useEffect(update, [update]);

  return (
    <blockquote>
      <p className="sr-only">{text}</p>
      <p ref={ref} aria-hidden="true" className="statute">{words.map((word, i) => <span key={i}>{word} </span>)}</p>
    </blockquote>
  );
};

export const HeroConsole = ({ onSelectQuery, onNavigateToView, activeDocCount = 6 }) => {
  const listRef = useRef(null);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');
  const { subscribeScroll } = useLenisControls();

  useEffect(
    () => observeScrollReveal(listRef.current?.children, { yOffset: 28, staggerDelay: 70, duration: 800, subscribeScroll }),
    [subscribeScroll]
  );

  const ask = () => {
    const text = question.trim();
    if (!text) {
      setError('Describe what happened first. A sentence or two is enough.');
      return;
    }
    onSelectQuery(text);
  };

  return (
    <>
      <CaseFile>
        <h1 className="file-title"><span><span>Red tape,</span></span><span><span>untied.</span></span></h1>
        <div className="file-hero-body">
          <p className="lexora-lede mt-7 mb-9">
            Tell Lexora what happened. It finds the Indian law that applies, then lays out the steps, the deadlines and the papers you need.
          </p>
          <div className="max-w-xl">
            <AskBox value={question} error={error} onSubmit={ask} onChange={(text) => { setQuestion(text); setError(''); }} />
          </div>
        </div>
      </CaseFile>

      <section className="lexora-wrap" style={{ paddingBlock: 'var(--space-section)' }} aria-labelledby="situations-title">
        <h2 id="situations-title" className="lexora-display mb-12 sm:mb-16">Start from something familiar</h2>
        <div ref={listRef}>
          {SITUATIONS.map((item) => (
            <button key={item.title} type="button" className="situation" onClick={() => onSelectQuery(item.query)}>
              <span className="situation-title">{item.title}</span>
              <span className="situation-law">{item.law}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="lexora-wrap" style={{ paddingBottom: 'var(--space-section)' }} aria-labelledby="sources-title">
        <h2 id="sources-title" className="text-lg font-medium mb-8">You can always read the law yourself</h2>
        <ReadAlong text={RTI_SECTION.content} />
        <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-3">
          <p className="text-[var(--text-muted)]">{RTI_ACT.title}, {RTI_SECTION.sectionNumber}</p>
          <button type="button" className="lexora-link" onClick={() => onNavigateToView('knowledge')}>Browse all {activeDocCount} sources</button>
        </div>
      </section>
    </>
  );
};
