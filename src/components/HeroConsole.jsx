import React, { useEffect, useRef } from 'react';
import { ArrowRight, BookOpen, FileText, Scale, Search } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { animateStaggeredEntrance } from '../utils/motion.js';

export const HeroConsole = ({ onSelectQuery, onNavigateToView, onOpenCommandPalette, activeDocCount = 6 }) => {
  const rootRef = useRef(null);
  useEffect(() => {
    const animation = animateStaggeredEntrance(rootRef.current.querySelectorAll('[data-entrance]'), { yOffset: 10, staggerDelay: 60 });
    return () => animation?.revert();
  }, []);
  const cases = [
    {
      title: 'Consumer Protection: Laptop Defect',
      statute: 'Consumer Protection Act, 2019 (Section 35)',
      status: 'Notice Stage',
      query:
        "I purchased an industrial laptop for 85,000 INR from a registered dealer 4 months ago. The motherboard failed within 30 days and the seller refuses to repair or refund despite 1-year warranty. What is the legal process, which consumer forum handles this, what documents do I need to prepare, and what are my deadlines?"
    },
    {
      title: 'Commercial Tenancy: Section 106 Notice',
      statute: 'Transfer of Property Act, 1882 (Section 106)',
      status: 'Pre-Litigation',
      query:
        'My commercial tenant has not paid rent for the last 3 months under an unexpired monthly lease deed. I want to terminate the tenancy lawfully and regain physical possession of the shop. How do I serve the statutory notice under the Transfer of Property Act, what are the notice periods, and what civil court steps follow if they refuse to vacate?'
    },
    {
      title: 'Cheque Dishonour: Section 138 Notice',
      statute: 'Negotiable Instruments Act, 1881 (Section 138)',
      status: '30-Day Window',
      query:
        "A business client issued a cheque of 4,50,000 INR for goods supplied, which was returned by my bank with the return memo stating 'Funds Insufficient' dated 5 days ago. What is the statutory notice procedure under Section 138 of the Negotiable Instruments Act, what are the mandatory timelines for notice and court complaint, and what documents must be preserved?"
    },
    {
      title: 'Trademark Opposition: Form TM-O',
      statute: 'Trade Marks Act, 1999 (Section 21)',
      status: 'Journal Period',
      query:
        'I want to register a trademark for my software startup under Nice Class 42. What is the procedure for Form TM-A on IP India, what are the official fees for startups, and if a conflicting mark was published in the Trade Marks Journal 2 months ago, how much time do I have to file Form TM-O opposition?'
    }
  ];

  const labels = ['A purchase went wrong', 'A tenant has stopped paying', 'A cheque has bounced', 'A trademark needs protecting'];
  return (
    <div ref={rootRef} className="lexora-home">
      <section className="lexora-hero">
        <div data-entrance className="space-y-7">
          <p className="lexora-eyebrow"><span className="lexora-dot" /> A little clarity. A confident next step.</p>
          <h1 className="lexora-hero-title">Legal questions.<br /><em>Clearer answers.</em></h1>
          <p className="lexora-hero-copy">Understand your options, organise your documents, and find your next step — with guidance connected to Indian legal sources.</p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => onNavigateToView('assistant')}>Ask a question <ArrowRight aria-hidden="true" className="inline ml-2 w-4 h-4" /></Button>
            <Button size="lg" variant="outline" onClick={() => onNavigateToView('knowledge')}>Explore legal sources</Button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-2"><BookOpen className="w-4 h-4" aria-hidden="true" /> {activeDocCount} source documents</span>
            <span className="inline-flex items-center gap-2"><FileText className="w-4 h-4" aria-hidden="true" /> Practical checklists & drafts</span>
          </div>
        </div>
        <aside data-entrance className="lexora-preview" aria-label="What your guidance includes">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-5"><span className="lexora-eyebrow">Your path forward</span><Scale className="w-6 h-6 text-[var(--accent-primary)]" aria-hidden="true" /></div>
          <h2 className="font-serif text-3xl leading-tight my-6">Make sense of<br />what comes next.</h2>
          <ol className="space-y-5">
            {[
              ['Understand your situation', 'Start with the facts, in your own words.'],
              ['See the steps and sources', 'Review the process and the references behind it.'],
              ['Get organised', 'Work through a checklist and prepare a draft.']
            ].map(([title, detail], i) => <li key={title} className="flex gap-4"><span className="lexora-step">0{i + 1}</span><div><h3 className="font-semibold text-sm">{title}</h3><p className="text-sm text-[var(--text-muted)] mt-1">{detail}</p></div></li>)}
          </ol>
          <p className="mt-7 pt-5 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">A starting point for understanding your matter. Review important decisions with a qualified legal professional.</p>
        </aside>
      </section>
      <section className="py-12 sm:py-16 border-t border-[var(--border-subtle)]" aria-labelledby="examples-title">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7"><div><p className="lexora-eyebrow mb-3">Start somewhere familiar</p><h2 id="examples-title" className="font-serif text-3xl sm:text-4xl">Everyday situations. Practical guidance.</h2></div><button className="lexora-text-button" onClick={onOpenCommandPalette}><Search className="w-4 h-4" aria-hidden="true" /> Browse shortcuts</button></div>
        <div className="grid sm:grid-cols-2 gap-4">{cases.map((item, i) => <button key={item.title} onClick={() => onSelectQuery(item.query)} className="lexora-example group"><span className="lexora-step">0{i + 1}</span><span className="min-w-0"><span className="block font-semibold mb-1">{labels[i]}</span><span className="block text-sm text-[var(--text-muted)]">{item.statute}</span><span className="block text-xs text-[var(--accent-primary)] mt-3">Run example question</span></span><ArrowRight className="w-5 h-5 shrink-0 ml-auto group-hover:translate-x-1 transition-transform" aria-hidden="true" /></button>)}</div>
      </section>
      <section className="lexora-explainer"><div><p className="lexora-eyebrow mb-3">Built around the source</p><h2 className="font-serif text-3xl sm:text-4xl">Clarity you can look into.</h2><p className="mt-4 max-w-xl text-[var(--text-secondary)]">Explore the legal references, review the supporting details, and keep track of the information your matter still needs.</p></div><Button variant="outline" onClick={() => onNavigateToView('performance')}>How Lexora works <ArrowRight className="inline w-4 h-4 ml-2" aria-hidden="true" /></Button></section>
    </div>
  );
};
