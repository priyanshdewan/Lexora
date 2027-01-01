import React, { useState, useMemo } from 'react';
import { Plus, Search, Check } from 'lucide-react';
import { ragEngine } from '../services/ragEngine.js';
import { MagicButton } from './magic/index.js';
import { Input, Textarea, Select } from './ui/FormControls.jsx';
import { Modal } from './ui/Modal.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const KnowledgeBaseView = ({ onCorpusUpdated }) => {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState(() => ragEngine.getAllDocuments());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [openDocs, setOpenDocs] = useState({});

  // New document form state
  const [title, setTitle] = useState('');
  const [category] = useState('statute');
  const [tier, setTier] = useState(1);
  const [authority, setAuthority] = useState('');
  const [jurisdiction] = useState('National');
  const [sectionNumber, setSectionNumber] = useState('');
  const [clause] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [sectionTitle, setSectionTitle] = useState('');
  const [content, setContent] = useState('');
  const [fees, setFees] = useState('');
  const [deadlines, setDeadlines] = useState('');
  const [portal, setPortal] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [saveSuccess, setSaveSuccess] = useState(false);

  const totalSections = useMemo(
    () => documents.reduce((acc, doc) => acc + doc.sections.length, 0),
    [documents]
  );

  const filteredDocs = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return documents.filter((doc) => {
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

  const resetForm = () => {
    setTitle('');
    setAuthority('');
    setTier(1);
    setSectionNumber('');
    setPageNumber(1);
    setSectionTitle('');
    setContent('');
    setFees('');
    setDeadlines('');
    setPortal('');
    setFormErrors({});
  };

  const handleAddDocument = (e) => {
    e.preventDefault();
    const errors = {};
    if (!title.trim()) errors.title = 'Document or statute title is required.';
    if (!sectionNumber.trim()) errors.sectionNumber = 'Section or article number is required.';
    if (!content.trim() || content.trim().length < 20) {
      errors.content = 'Provide at least 20 characters of verified statutory provision text.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const newDoc = {
      id: `doc-custom-${Date.now()}`,
      title: title.trim(),
      category,
      tier: parseInt(tier, 10),
      authority: authority.trim() || 'Designated Statutory Authority',
      jurisdiction: jurisdiction || 'National',
      publicationDate: new Date().toISOString().split('T')[0],
      effectiveDate: new Date().toISOString().split('T')[0],
      sections: [
        {
          sectionNumber: sectionNumber.trim(),
          clause: clause || 'General',
          pageNumber: parseInt(pageNumber, 10) || 1,
          title: sectionTitle.trim() || sectionNumber.trim(),
          content: content.trim(),
          fees: fees.trim() || 'As prescribed by the applicable rules.',
          deadlines: deadlines.trim() || 'Within statutory limitation period.',
          portal: portal.trim() || 'Designated filing office or portal.'
        }
      ]
    };

    ragEngine.saveCustomDocument(newDoc);
    setDocuments(ragEngine.getAllDocuments());
    onCorpusUpdated?.();
    setSaveSuccess(true);
    showToast({
      variant: 'success',
      title: 'Source added',
      message: `${newDoc.title} is now part of the library.`
    });

    setTimeout(() => {
      setSaveSuccess(false);
      setShowAddModal(false);
      resetForm();
    }, 650);
  };

  return (
    <div className="lexora-wrap py-16 sm:py-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14">
        <div>
          <h1 className="lexora-display">The legal library</h1>
          <p className="lexora-lede mt-6">
            Every answer comes from these {documents.length} sources and their {totalSections} sections. Read them here, or add one of your own.
          </p>
        </div>
        <MagicButton size="lg" icon={Plus} onClick={() => setShowAddModal(true)} className="self-start md:self-auto">
          Add a source
        </MagicButton>
      </div>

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
        </Select>
      </div>

      {filteredDocs.length === 0 ? (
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
            const isOpen = isDocOpen(doc.id);
            return (
              <article key={doc.id} className="border-t border-[var(--border-subtle)] last:border-b">
                <h2>
                  <button
                    type="button"
                    onClick={() => toggleDocExpanded(doc.id)}
                    aria-expanded={isOpen}
                    aria-controls={`source-${doc.id}`}
                    className="group w-full flex items-center justify-between gap-6 py-6 sm:py-8 text-left cursor-pointer"
                  >
                    <span className="min-w-0">
                      <span className="block text-[clamp(1.25rem,2.2vw,1.75rem)] leading-tight tracking-[-.03em]">{doc.title}</span>
                      <span className="block text-sm text-[var(--text-muted)] mt-2">Tier {doc.tier}. {doc.authority}</span>
                    </span>
                    <span className={`shrink-0 grid place-items-center w-11 h-11 rounded-full border transition-[transform,background-color,color,border-color] duration-500 ease-[var(--ease-out)] ${isOpen ? 'rotate-45 bg-[var(--accent-primary)] text-[var(--accent-contrast)] border-transparent' : 'border-[var(--border-strong)] group-hover:bg-[var(--bg-surface-subtle)]'}`}>
                      <Plus className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                  </button>
                </h2>
                <div id={`source-${doc.id}`} className="fold" data-open={isOpen}>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] pb-6">Applies to: {doc.jurisdiction}</p>
                    {doc.sections.map((sec, sIdx) => (
                      <section key={sIdx} className="grid md:grid-cols-[14rem_minmax(0,1fr)] gap-x-10 gap-y-3 pb-12">
                        <div>
                          <p className="font-medium">{sec.sectionNumber}</p>
                          <p className="text-sm text-[var(--text-muted)]">{sec.clause ? `${sec.clause}, ` : ''}page {sec.pageNumber}</p>
                        </div>
                        <div className="max-w-[46rem]">
                          <h3 className="text-lg font-medium">{sec.title}</h3>
                          <p className="font-serif text-lg leading-relaxed mt-2">{sec.content}</p>
                          <dl className="grid sm:grid-cols-3 gap-5 mt-6 text-sm">
                            <div><dt className="text-[var(--text-muted)]">Fee</dt><dd>{sec.fees}</dd></div>
                            <div><dt className="text-[var(--text-muted)]">Deadline</dt><dd className="text-[var(--status-warning)]">{sec.deadlines}</dd></div>
                            <div><dt className="text-[var(--text-muted)]">Where to file</dt><dd>{sec.portal}</dd></div>
                          </dl>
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

      {/* Accessible Add Document Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setFormErrors({});
        }}
        titleId="add-document-modal-title"
        title="Add a legal source"
        subtitle="Saved in this browser and used in your answers"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleAddDocument} noValidate className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Title"
              required
              value={title}
              error={formErrors.title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formErrors.title) setFormErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="e.g. State Tenancy Regulations, 2024"
            />
            <Input
              label="Issued by"
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
              placeholder="e.g. Department of Revenue"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Tier" value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="1">Tier 1: Law / Statute</option>
              <option value="2">Tier 2: Rule / Regulation</option>
              <option value="3">Tier 3: Notification</option>
              <option value="4">Tier 4: Guideline</option>
              <option value="5">Tier 5: Form</option>
              <option value="6">Tier 6: Court Rule</option>
            </Select>

            <Input
              label="Section / Article"
              required
              value={sectionNumber}
              error={formErrors.sectionNumber}
              onChange={(e) => {
                setSectionNumber(e.target.value);
                if (formErrors.sectionNumber) setFormErrors((p) => ({ ...p, sectionNumber: '' }));
              }}
              placeholder="e.g. Section 14"
            />

            <Input
              label="Page Number"
              type="number"
              min={1}
              value={pageNumber}
              onChange={(e) => setPageNumber(e.target.value)}
            />
          </div>

          <Input
            label="Section Heading / Description"
            value={sectionTitle}
            onChange={(e) => setSectionTitle(e.target.value)}
            placeholder="e.g. Mandatory Notice Period Prior to Eviction"
          />

          <Textarea
            label="Text of the section"
            required
            rows={4}
            value={content}
            error={formErrors.content}
            onChange={(e) => {
              setContent(e.target.value);
              if (formErrors.content) setFormErrors((p) => ({ ...p, content: '' }));
            }}
            placeholder="Paste the verified statutory text or procedural instruction here..."
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Applicable Fees"
              value={fees}
              onChange={(e) => setFees(e.target.value)}
              placeholder="e.g. 500 INR"
            />
            <Input
              label="Statutory Deadline"
              value={deadlines}
              onChange={(e) => setDeadlines(e.target.value)}
              placeholder="e.g. 30 days from notice"
            />
            <Input
              label="Portal / Registry"
              value={portal}
              onChange={(e) => setPortal(e.target.value)}
              placeholder="e.g. District Rent Authority"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <MagicButton
              variant="secondary"
              size="md"
              onClick={() => {
                setShowAddModal(false);
                setFormErrors({});
              }}
            >
              Cancel
            </MagicButton>
            <MagicButton
              type="submit"
              variant="primary"
              size="md"
              icon={saveSuccess ? Check : Plus}
            >
              {saveSuccess ? 'Source added' : 'Add source'}
            </MagicButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
