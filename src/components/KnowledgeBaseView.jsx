import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { addDocument, listDocuments } from '../services/api.js';
import { markMoved, readOldSources, toRequest, typedDetails } from '../services/oldSources.js';
import { SourceFacts } from './SourceFacts.jsx';
import { MagicButton } from './magic/index.js';
import { Input, Textarea, Select } from './ui/FormControls.jsx';
import { Modal } from './ui/Modal.jsx';
import { useToast } from '../context/ToastContext.jsx';

const EMPTY_FORM = {
  title: '', authority: '', tier: '', jurisdiction: 'India', sectionNumber: '', pageNumber: '1',
  sectionTitle: '', content: '', effectiveFrom: '', effectiveTo: '', sourceUrl: ''
};

const checkForm = (f) => {
  const errors = {};
  if (f.title.trim().length < 3) errors.title = 'Give the name of the act, rule or document.';
  if (f.authority.trim().length < 2) errors.authority = 'Say who issued it.';
  if (!f.tier) errors.tier = 'Choose what kind of source it is.';
  if (f.jurisdiction.trim().length < 2) errors.jurisdiction = 'Write India, or the name of the state.';
  if (!f.sectionNumber.trim()) errors.sectionNumber = 'Give the section or article number.';
  if (!(Number.isInteger(Number(f.pageNumber)) && Number(f.pageNumber) >= 1)) errors.pageNumber = 'Use a page number from 1 up.';
  if (f.content.trim().length < 20) errors.content = 'Paste at least 20 characters of the section.';
  if (f.sourceUrl.trim() && !/^https?:\/\/\S+$/.test(f.sourceUrl.trim())) errors.sourceUrl = 'Start the link with https://';
  if (f.effectiveFrom && f.effectiveTo && f.effectiveTo < f.effectiveFrom) errors.effectiveTo = 'This is before the start date.';
  return errors;
};

export const KnowledgeBaseView = ({ onCountChange }) => {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [openDocs, setOpenDocs] = useState({});

  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [oldSources, setOldSources] = useState(readOldSources);
  const [isMoving, setIsMoving] = useState(false);
  const [moveError, setMoveError] = useState('');

  const load = useCallback(async (signal) => {
    setLoadError('');
    try {
      const docs = await listDocuments(signal);
      setDocuments(docs);
      onCountChange?.(docs.length);
    } catch (err) {
      if (!signal?.aborted) setLoadError(err.message);
    }
  }, [onCountChange]);

  useEffect(() => {
    const request = new AbortController();
    load(request.signal);
    return () => request.abort();
  }, [load]);

  const totalSections = useMemo(
    () => (documents ?? []).reduce((acc, doc) => acc + doc.sections.length, 0),
    [documents]
  );

  const filteredDocs = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return (documents ?? []).filter((doc) => {
      const matchesQuery =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.authority.toLowerCase().includes(q) ||
        doc.sections.some(
          (s) =>
            s.content.toLowerCase().includes(q) ||
            s.title.toLowerCase().includes(q) ||
            s.sectionNumber.toLowerCase().includes(q)
        );
      const matchesTier = selectedTier === 'all' || doc.tier.toString() === selectedTier;
      return matchesQuery && matchesTier;
    });
  }, [documents, searchQuery, selectedTier]);

  // Sources start closed, and open on their own while you search so matches are visible.
  const isDocOpen = (id) => openDocs[id] ?? Boolean(searchQuery.trim());
  const toggleDocExpanded = (id) => setOpenDocs((prev) => ({ ...prev, [id]: !isDocOpen(id) }));

  const setField = (name) => (e) => {
    const { value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const closeForm = () => {
    setShowAddModal(false);
    setFormErrors({});
    setSaveError('');
  };

  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    const errors = checkForm(form);
    setFormErrors(errors);
    setSaveError('');
    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    try {
      const saved = await addDocument({
        title: form.title,
        tier: Number(form.tier),
        authority: form.authority,
        jurisdiction: form.jurisdiction,
        effectiveFrom: form.effectiveFrom || null,
        effectiveTo: form.effectiveTo || null,
        sourceUrl: form.sourceUrl.trim() || null,
        sections: [{
          sectionNumber: form.sectionNumber,
          pageNumber: Number(form.pageNumber),
          title: form.sectionTitle,
          content: form.content
        }]
      });
      showToast({ variant: 'success', title: 'Source added', message: `${saved.title} is saved in the library.` });
      setForm(EMPTY_FORM);
      closeForm();
      load();
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleMove = async () => {
    setIsMoving(true);
    setMoveError('');
    try {
      for (const doc of oldSources) {
        await addDocument(toRequest(doc));
        markMoved(doc);
      }
      showToast({ variant: 'success', title: 'Sources moved', message: 'They are now saved in the library.' });
    } catch (err) {
      setMoveError(err.message);
    } finally {
      setOldSources(readOldSources());
      setIsMoving(false);
      load();
    }
  };

  const typedByHand = oldSources.flatMap(typedDetails);

  return (
    <div className="lexora-wrap py-16 sm:py-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14">
        <div>
          <h1 className="lexora-display">The legal library</h1>
          <p className="lexora-lede mt-6">
            {documents
              ? `Every answer comes from these ${documents.length} sources and their ${totalSections} sections. Read them here, or add one of your own.`
              : 'Every answer comes from the sources listed here.'}
          </p>
        </div>
        <MagicButton size="lg" icon={Plus} onClick={() => setShowAddModal(true)} className="self-start md:self-auto">
          Add a source
        </MagicButton>
      </div>

      {oldSources.length > 0 && (
        <div className="mb-10 pl-6 border-l-2 border-[var(--tape)]">
          <p className="font-medium">{oldSources.length === 1 ? 'One source you added is' : `${oldSources.length} sources you added are`} only in this browser</p>
          <p className="mt-1 text-[var(--text-secondary)] max-w-[65ch]">
            Lexora no longer reads sources from the browser. Move to the library what you want in answers: {oldSources.map((d) => d.title).join(', ')}.
          </p>
          {typedByHand.length > 0 && (
            <p className="mt-2 text-sm text-[var(--text-muted)] max-w-[70ch]">
              These details were typed beside the text, so they are not moved: {typedByHand.join('; ')}. A copy stays in this browser.
            </p>
          )}
          {moveError && <p role="alert" className="mt-2 text-sm text-[var(--status-danger)]">{moveError}</p>}
          <MagicButton variant="secondary" size="sm" className="mt-4" onClick={handleMove} disabled={isMoving}>
            {isMoving ? 'Moving…' : 'Move to the library'}
          </MagicButton>
        </div>
      )}

      {/* Search & Tier Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search legal sources"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setOpenDocs({});
            }}
            placeholder="Search by act, section or keyword"
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] pl-11 pr-4 py-3 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] transition-colors"
          />
        </div>

        <Select
          aria-label="Filter by tier"
          value={selectedTier}
          onChange={(e) => setSelectedTier(e.target.value)}
          containerClassName="sm:w-72"
        >
          <option value="all">All tiers</option>
          <option value="1">Tier 1: Official Laws and Statutes</option>
          <option value="2">Tier 2: Government Rules and Regulations</option>
          <option value="3">Tier 3: Government Notifications</option>
          <option value="4">Tier 4: Procedural Guidelines</option>
          <option value="5">Tier 5: Official Forms</option>
          <option value="6">Tier 6: Court Rules and Judgments</option>
          <option value="7">Tier 7: Commentary</option>
          <option value="8">Tier 8: Other material</option>
        </Select>
      </div>

      {loadError ? (
        <div role="alert" className="py-20">
          <h2 className="text-2xl font-medium">The library could not be opened</h2>
          <p className="text-[var(--text-muted)] mt-2 mb-6">{loadError}</p>
          <MagicButton variant="secondary" onClick={() => load()}>Try again</MagicButton>
        </div>
      ) : !documents ? (
        <p role="status" className="py-20 text-[var(--text-muted)]">Opening the library…</p>
      ) : filteredDocs.length === 0 ? (
        <div className="py-20">
          <h2 className="text-2xl font-medium">No sources match</h2>
          <p className="text-[var(--text-muted)] mt-2 mb-6">Try a different word, or show everything again.</p>
          <MagicButton variant="secondary" onClick={() => { setSearchQuery(''); setSelectedTier('all'); setOpenDocs({}); }}>
            Clear search and filter
          </MagicButton>
        </div>
      ) : (
        <div className="mt-10">
          {filteredDocs.map((doc) => {
            const docKey = `${doc.id}-${doc.version}`;
            const isOpen = isDocOpen(docKey);
            return (
              <article key={docKey} className="border-t border-[var(--border-subtle)] last:border-b">
                <h2>
                  <button
                    type="button"
                    onClick={() => toggleDocExpanded(docKey)}
                    aria-expanded={isOpen}
                    aria-controls={`source-${docKey}`}
                    className="group w-full flex items-center justify-between gap-6 py-6 sm:py-8 text-left cursor-pointer"
                  >
                    <span className="min-w-0">
                      <span className="block text-[clamp(1.25rem,2.2vw,1.75rem)] leading-tight tracking-[-.03em]">{doc.title}</span>
                      <span className="block text-sm text-[var(--text-muted)] mt-2">Tier {doc.tier}. {doc.authority}{doc.provenance !== 'official' && '. Added by a user, not checked'}</span>
                    </span>
                    <span className={`shrink-0 grid place-items-center w-11 h-11 rounded-full border transition-[transform,background-color,color,border-color] duration-500 ease-[var(--ease-out)] ${isOpen ? 'rotate-45 bg-[var(--accent-primary)] text-[var(--accent-contrast)] border-transparent' : 'border-[var(--border-strong)] group-hover:bg-[var(--bg-surface-subtle)]'}`}>
                      <Plus className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                  </button>
                </h2>
                <div id={`source-${docKey}`} className="fold" data-open={isOpen}>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] pb-6">Applies to: {doc.jurisdiction}</p>
                    {doc.sections.map((sec, sIdx) => (
                      <section key={sIdx} className="grid md:grid-cols-[14rem_minmax(0,1fr)] gap-x-10 gap-y-3 pb-12">
                        <div>
                          <p className="font-medium">{sec.sectionNumber}</p>
                          <p className="text-sm text-[var(--text-muted)]">{sec.clause ? `${sec.clause}, ` : ''}Page {sec.pageNumber}</p>
                        </div>
                        <div className="max-w-[46rem]">
                          <h3 className="text-lg font-medium">{sec.title}</h3>
                          <p className="font-serif text-lg leading-relaxed mt-2 mb-6 whitespace-pre-line">{sec.content}</p>
                          <SourceFacts source={{ ...doc, ...sec }} />
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={showAddModal}
        onClose={closeForm}
        titleId="add-document-modal-title"
        title="Add a legal source"
        subtitle="Saved in the shared library and marked as added by a user"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleAddDocument} noValidate className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Title" required value={form.title} error={formErrors.title} onChange={setField('title')} placeholder="e.g. State Tenancy Regulations, 2024" />
            <Input label="Issued by" required value={form.authority} error={formErrors.authority} onChange={setField('authority')} placeholder="e.g. Department of Revenue" />
            <Select label="Kind of source" required value={form.tier} error={formErrors.tier} onChange={setField('tier')}>
              <option value="">Choose one</option>
              <option value="1">Act</option>
              <option value="2">Rule or regulation</option>
              <option value="3">Notification</option>
              <option value="4">Guideline</option>
              <option value="5">Form</option>
              <option value="6">Court rule or judgment</option>
              <option value="7">Commentary</option>
              <option value="8">Something else</option>
            </Select>
            <Input label="Applies in" required value={form.jurisdiction} error={formErrors.jurisdiction} onChange={setField('jurisdiction')} hint="India, or one state" />
            <Input label="Section or article" required value={form.sectionNumber} error={formErrors.sectionNumber} onChange={setField('sectionNumber')} placeholder="e.g. Section 14" />
            <Input label="Page" type="number" min={1} value={form.pageNumber} error={formErrors.pageNumber} onChange={setField('pageNumber')} />
          </div>

          <Input label="Section heading" value={form.sectionTitle} onChange={setField('sectionTitle')} placeholder="e.g. Notice before eviction" />

          <Textarea
            label="Text of the section"
            required
            rows={5}
            value={form.content}
            error={formErrors.content}
            onChange={setField('content')}
            hint="Paste the exact wording, with any fee or deadline it states. Answers quote this text."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="In force from" type="date" value={form.effectiveFrom} onChange={setField('effectiveFrom')} hint="Leave empty if you do not know" />
            <Input label="In force until" type="date" value={form.effectiveTo} error={formErrors.effectiveTo} onChange={setField('effectiveTo')} hint="Only if it has ended" />
          </div>
          <Input label="Link to the original" type="url" value={form.sourceUrl} error={formErrors.sourceUrl} onChange={setField('sourceUrl')} placeholder="https://" />

          {saveError && <p role="alert" className="text-sm text-[var(--status-danger)]">The source was not added. {saveError}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <MagicButton variant="secondary" size="md" onClick={closeForm}>Cancel</MagicButton>
            <MagicButton type="submit" variant="primary" size="md" icon={Plus} disabled={isSaving}>{isSaving ? 'Adding…' : 'Add source'}</MagicButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
