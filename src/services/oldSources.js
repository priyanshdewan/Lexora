/**
 * Earlier versions kept added sources in this browser only. They were never part of the library on the server,
 * so the Legal sources page offers to move them. The originals are kept under a second key.
 */
const OLD_KEY = 'legal_rag_custom_documents';
const KEPT_KEY = 'legal_rag_moved_documents';

// Text the old form filled in by itself. It was never in the source.
const FILLER = new Set([
  'As prescribed by the applicable rules.',
  'Within statutory limitation period.',
  'Designated filing office or portal.',
  'Designated Statutory Authority'
]);

const read = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

export const readOldSources = () => read(OLD_KEY).filter((doc) => doc?.title && Array.isArray(doc.sections));

/** Typed fees, deadlines and filing places that are not in the section's own text, so they cannot be moved as law. */
export const typedDetails = (doc) =>
  doc.sections.flatMap((s) => [s.fees, s.deadlines, s.portal].filter((v) => v && !FILLER.has(v)));

export const toRequest = (doc) => ({
  id: /^doc-custom-[a-z0-9-]{1,60}$/.test(doc.id) ? doc.id : null,
  title: doc.title,
  category: doc.category || 'statute',
  tier: doc.tier || 8,
  authority: !doc.authority || FILLER.has(doc.authority) ? 'Not stated' : doc.authority,
  jurisdiction: !doc.jurisdiction || doc.jurisdiction === 'National' ? 'India' : doc.jurisdiction,
  sections: doc.sections.map((s) => ({
    sectionNumber: s.sectionNumber,
    clause: s.clause && s.clause !== 'General' ? s.clause : null,
    pageNumber: s.pageNumber || 1,
    title: s.title || '',
    content: s.content
  }))
});

export const markMoved = (doc) => {
  localStorage.setItem(KEPT_KEY, JSON.stringify([...read(KEPT_KEY), doc]));
  localStorage.setItem(OLD_KEY, JSON.stringify(read(OLD_KEY).filter((d) => d.id !== doc.id)));
};
