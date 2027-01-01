import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLenisScroll, useLenisControls } from './smooth/LenisProvider.jsx';

const clamp = (n) => Math.min(1, Math.max(0, n));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// Each caption lifts the sheet before it off the stack.
const CAPTIONS = [
  {
    title: 'First, the law that applies.',
    body: 'Lexora searches its library of Indian acts and shows you the exact section, clause and page it relied on.'
  },
  {
    title: 'Then the deadlines it sets.',
    body: 'Each one is quoted word for word, with its section and page. Deadlines are always marked in red.'
  },
  {
    title: 'What it doesn’t say.',
    body: 'If a fee or a deadline is not in the sources, Lexora tells you so and never fills the gap with a guess.'
  },
  {
    title: 'And a notice template to edit.',
    body: 'The wording is fixed and not checked against the law. Add the names, addresses and amount, then print it or save it as a PDF. Have a lawyer check it before you send it.'
  }
];

// The tape runs across, then down, then ties in a bow. It comes undone in reverse.
const TAPE = [
  { d: 'M0 236 H400', from: 0.45 },
  { d: 'M200 0 V528', from: 0.3 },
  { d: 'M200 236 C150 176 96 190 104 222 C110 250 160 246 200 236', from: 0.1 },
  { d: 'M200 236 C250 176 304 190 296 222 C290 250 240 246 200 236', from: 0.1 },
  { d: 'M200 236 C186 268 168 292 142 316', from: 0, shade: true },
  { d: 'M200 236 C214 268 236 288 262 322', from: 0, shade: true }
];

/**
 * The home page scene. The hero and captions scroll normally while the bundle stays in view,
 * so the scene needs no scroll hijacking and the text stays in reading order.
 */
export const CaseFile = ({ children }) => {
  const sheetsRef = useRef([]);
  const captionsRef = useRef([]);
  const tapeRef = useRef([]);
  const activeRef = useRef(-1);
  const [active, setActive] = useState(-1);
  const { reducedMotion } = useLenisControls();

  const update = useCallback(() => {
    const vh = window.innerHeight;
    const untied = clamp(window.scrollY / (vh * 0.26));
    tapeRef.current.forEach((path, i) => {
      if (!path) return;
      const t = clamp((untied - TAPE[i].from) / 0.5);
      path.style.strokeDashoffset = String(reducedMotion ? Math.round(untied) : t);
      path.style.opacity = (reducedMotion ? untied > 0.5 : t >= 1) ? '0' : '1';
    });

    // 0 = still on the stack, 1 = fully lifted away
    const lifted = captionsRef.current.map((el, i) => {
      if (!el) return 0;
      const [start, span] = i === 0 ? [0.66, 0.42] : [0.92, 0.6]; // the first sheet waits for the tape
      const t = clamp((vh * start - el.getBoundingClientRect().top) / (vh * span));
      return reducedMotion ? Math.round(t) : easeInOut(t);
    });

    let gone = 0;
    sheetsRef.current.forEach((sheet, i) => {
      if (!sheet) return;
      const lift = lifted[i] ?? 0;
      const depth = i - gone;
      gone += lift;
      if (reducedMotion) {
        sheet.style.transform = 'none';
        sheet.style.opacity = lift ? '0' : '1';
        return;
      }
      sheet.style.transform = `translate3d(${depth * 7 - lift * 26}px, ${depth * 7 - lift * vh * 0.95}px, 0) rotate(${depth * 0.7 - lift * 11}deg)`;
      sheet.style.opacity = String(1 - clamp((lift - 0.75) / 0.25));
    });

    const next = lifted.filter((l) => l > 0.5).length - 1;
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
  }, [reducedMotion]);

  useLenisScroll(update);
  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update]);

  const sheet = (i) => ({ ref: (el) => { sheetsRef.current[i] = el; }, className: 'file-sheet', style: { zIndex: 5 - i } });

  return (
    <section className="lexora-wrap file-scene">
      <div className="file-hero">{children}</div>

      {/* Illustration of an example answer; the captions carry the meaning. */}
      <div className="file-stage" aria-hidden="true">
        <div className="file-stack">
          <div {...sheet(0)}>
            <h3>What happened</h3>
            <p style={{ fontSize: '1.3em', lineHeight: 1.5 }}>
              A client gave me a cheque for ₹4,50,000. The bank returned it five days ago, marked “Funds Insufficient”.
            </p>
            <p style={{ fontSize: '1.3em', lineHeight: 1.5, marginTop: '1em' }}>What can I do, and how long do I have?</p>
          </div>

          <div {...sheet(1)}>
            <h3>The law</h3>
            <p className="file-sheet-law">
              Where any cheque drawn by a person on an account maintained by him with a banker […] is returned by the bank unpaid…
            </p>
            <p style={{ marginTop: 'auto' }}>
              <b>Negotiable Instruments Act, 1881</b><br /><small>Section 138, page 28</small>
            </p>
          </div>

          <div {...sheet(2)}>
            <h3>The deadlines</h3>
            <div className="file-row"><b>Demand notice to the drawer</b><small>Section 138(b), page 28</small><br /><span className="file-due">“within thirty days of the receipt of information by him from the bank”</span></div>
            <div className="file-row"><b>Time the drawer has to pay</b><small>Section 138(c), page 28</small><br /><span className="file-due">“within fifteen days of the receipt of the said notice”</span></div>
          </div>

          <div {...sheet(3)}>
            <h3>Not stated in these sources</h3>
            <div className="file-row"><b>The court fee</b><small>Ask at the court where you file</small></div>
            <div className="file-row"><b>How to send the notice</b><small>The act asks for it in writing, but names no method</small></div>
          </div>

          <div {...sheet(4)}>
            <h3>Notice template</h3>
            <div className="file-sheet-law" style={{ fontSize: '1.15em' }}>
              <p>Sir / Madam,</p>
              <p style={{ marginTop: '.8em' }}>Under instructions from and on behalf of my client, I do hereby serve upon you this formal statutory legal notice.</p>
              <p style={{ marginTop: '.8em' }}>You are called upon to pay the principal sum of ₹4,50,000 within 15 days of receipt.</p>
            </div>
            <p style={{ marginTop: 'auto', paddingTop: '.6em', borderTop: '1px solid var(--paper-rule)', alignSelf: 'flex-end', width: '45%' }}><small>Advocate for the client</small></p>
          </div>

          <svg className="file-tape" viewBox="0 0 400 528" preserveAspectRatio="none">
            {TAPE.map((t, i) => (
              <path key={t.d} ref={(el) => { tapeRef.current[i] = el; }} d={t.d} pathLength="1" className={t.shade ? 'is-shade' : undefined} />
            ))}
          </svg>
        </div>
      </div>

      <div className="file-captions">
        {CAPTIONS.map((caption, i) => (
          <div key={caption.title} ref={(el) => { captionsRef.current[i] = el; }} className="file-caption" data-active={active === i}>
            <h2 className="lexora-display max-w-[11em]">{caption.title}</h2>
            <p className="lexora-lede mt-6">{caption.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
