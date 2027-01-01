import React from 'react';
import { formatDate } from './ResponseRenderer.jsx';

const inForce = ({ effectiveFrom, effectiveTo }) => {
  if (effectiveFrom && effectiveTo) return `${formatDate(effectiveFrom)} to ${formatDate(effectiveTo)}`;
  if (effectiveFrom) return `Since ${formatDate(effectiveFrom)}`;
  if (effectiveTo) return `Until ${formatDate(effectiveTo)}`;
  return 'Date not given';
};

/** Where a section comes from: who published it, which text, and since when it applies. */
export const SourceFacts = ({ source }) => (
  <dl className="grid sm:grid-cols-3 gap-5 text-sm">
    <div>
      <dt className="text-[var(--text-muted)]">Origin</dt>
      <dd className={source.provenance === 'official' ? undefined : 'text-[var(--status-warning)] font-medium'}>
        {source.provenance === 'official' ? 'Official text' : 'Added by a user, not checked'}
        {source.sourceUrl && <> (<a className="lexora-link" href={source.sourceUrl} target="_blank" rel="noopener noreferrer">open the original</a>)</>}
      </dd>
    </div>
    <div><dt className="text-[var(--text-muted)]">In force</dt><dd>{inForce(source)}</dd></div>
    <div><dt className="text-[var(--text-muted)]">Edition</dt><dd>{source.edition || 'Not given'}</dd></div>
  </dl>
);
