import React, { useState } from 'react';
import { MagicButton } from './magic/index.js';

export const FIELDS = [
  { id: 'deadline', title: 'Deadlines and time limits', absent: 'a deadline' },
  { id: 'filing', title: 'Where and how to file', absent: 'where to file' },
  { id: 'fee', title: 'Fees', absent: 'a fee' },
  { id: 'document', title: 'Papers the law asks for', absent: 'any papers to attach' },
  { id: 'consequence', title: 'What can follow', absent: null },
  { id: 'rule', title: 'Other rules that apply', absent: null }
];

const SHOWN_AT_FIRST = 4;

export const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

const Section = ({ title, children }) => (
  <section className="answer-section">
    <h3>{title}</h3>
    <div>{children}</div>
  </section>
);

const ClaimItem = ({ claim, due, onOpenSource }) => (
  <li>
    {claim.text !== claim.quote && <p className="mb-2">{claim.text}</p>}
    <blockquote className={`answer-quote ${due ? 'answer-quote-due' : ''}`}>
      {claim.context && <span className="text-[var(--text-muted)]">{claim.context} </span>}
      {claim.quote}
    </blockquote>
    <p className="mt-2 text-sm text-[var(--text-muted)]">
      <button type="button" className="lexora-link text-left" onClick={() => onOpenSource(claim.chunkId)}>
        {claim.documentTitle}, {claim.sectionNumber}, page {claim.pageNumber}
      </button>
      {claim.provenance !== 'official' && ' (added by a user, not checked)'}
    </p>
  </li>
);

const ClaimGroup = ({ field, claims, onOpenSource }) => {
  const [open, setOpen] = useState(false);
  const shown = open ? claims : claims.slice(0, SHOWN_AT_FIRST);
  return (
    <Section title={field.title}>
      <ul className="space-y-7">
        {shown.map((c) => <ClaimItem key={`${c.chunkId}-${c.start}`} claim={c} due={field.id === 'deadline'} onOpenSource={onOpenSource} />)}
      </ul>
      {claims.length > SHOWN_AT_FIRST && (
        <button type="button" className="lexora-link mt-6 text-sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Show fewer' : `Show ${claims.length - SHOWN_AT_FIRST} more`}
        </button>
      )}
    </Section>
  );
};

const Missing = ({ items }) => (
  <ul className="space-y-4">
    {items.map((m) => (
      <li key={m.item}><p className="font-medium">{m.item}</p><p className="text-sm text-[var(--text-muted)]">{m.whyItMatters}</p></li>
    ))}
  </ul>
);

const Notes = ({ notes }) => (
  <ul className="space-y-3">
    {notes.map((note) => <li key={note} className="pl-4 border-l-2 border-[var(--tape)]">{note}</li>)}
  </ul>
);

export const ResponseRenderer = ({ dossier, onOpenNoticeDraft, onOpenSource }) => {
  const { claims, conflicts, missingInfo, notes, verification } = dossier;

  if (dossier.isInsufficient) {
    return (
      <div>
        <div className="pl-6 mb-10 border-l-2 border-[var(--tape)]">
          <p className="text-xl">I could not find sufficient information in the provided legal documents to verify this requirement.</p>
          {verification.abstentionReason && <p className="mt-3 text-[var(--text-muted)]">{verification.abstentionReason}</p>}
          <p className="mt-3 text-[var(--text-muted)]">You can add the act, rule or circular that applies under Legal sources, then ask again.</p>
        </div>
        {notes.length > 0 && <Section title="Good to know"><Notes notes={notes} /></Section>}
        {missingInfo.length > 0 && <Section title="Details that would help"><Missing items={missingInfo} /></Section>}
      </div>
    );
  }

  // Opening words of a list already stand in front of each of its items, so they need no entry of their own.
  const openings = new Set(claims.map((c) => c.context).filter(Boolean));
  const shown = claims.filter((c) => !openings.has(c.quote));
  const groups = FIELDS.map((field) => ({ field, items: shown.filter((c) => c.field === field.id) }));
  const absent = groups.filter((g) => g.items.length === 0 && g.field.absent).map((g) => g.field.absent);

  return (
    <div>
      <header className="mb-10">
        <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] leading-tight tracking-[-.035em]">What the law says</h2>
        <p className="mt-3">{dossier.matchedProvision}</p>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Law in force on {formatDate(dossier.asOf)}{dossier.state ? `, for ${dossier.state}` : ''}.{' '}
          {dossier.writtenBy === 'quotes' ? 'Every line below is quoted word for word.' : 'Summaries were written by a language model and checked against the quotes.'}
        </p>
      </header>

      {conflicts.length > 0 && (
        <div role="alert" className="mb-10 p-5 rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]">
          <p className="font-medium text-[var(--status-warning)]">These sources disagree</p>
          {conflicts.map((c) => (
            <div key={c.issue} className="mt-4 space-y-3 text-sm">
              <p>{c.issue}</p>
              <p><span className="font-medium">{c.sourceA}:</span> “{c.quoteA}”</p>
              <p><span className="font-medium">{c.sourceB}:</span> “{c.quoteB}”</p>
              <p className="text-[var(--text-secondary)]">{c.note}</p>
            </div>
          ))}
        </div>
      )}

      {groups.filter((g) => g.items.length > 0).map((g) => (
        <ClaimGroup key={g.field.id} field={g.field} claims={g.items} onOpenSource={onOpenSource} />
      ))}

      {absent.length > 0 && (
        <Section title="Not stated in these sources">
          <p>The sections found do not state {new Intl.ListFormat('en', { type: 'disjunction' }).format(absent)}. Check with the office where you file.</p>
        </Section>
      )}

      {notes.length > 0 && <Section title="Keep in mind"><Notes notes={notes} /></Section>}
      {missingInfo.length > 0 && <Section title="Details that would help"><Missing items={missingInfo} /></Section>}

      <Section title="How far to rely on this">
        <p className="text-[var(--text-secondary)]">
          {verification.supportedClaims} of {verification.checkedClaims} statements matched their source and are shown.
          {verification.rejectedClaims.length > 0 && ` ${verification.rejectedClaims.length} did not match and were left out.`}
          {' '}This is not legal advice. Ask a lawyer before you act on a deadline or go to court.
        </p>
        <MagicButton variant="outline" size="sm" className="mt-6" onClick={onOpenNoticeDraft}>Open the notice template</MagicButton>
      </Section>
    </div>
  );
};
