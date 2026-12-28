import React, { useState, useMemo } from 'react';
import {
  Database,
  Plus,
  Search,
  FileText,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw
} from 'lucide-react';
import { ragEngine } from '../services/ragEngine.js';
import { MagicButton } from './magic/index.js';
import { Badge, Card } from './ui/Card.jsx';
import { Input, Textarea, Select } from './ui/FormControls.jsx';
import { Modal } from './ui/Modal.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const KnowledgeBaseView = ({ onCorpusUpdated }) => {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState(() => ragEngine.getAllDocuments());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [collapsedDocs, setCollapsedDocs] = useState({});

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

  const toggleDocExpanded = (id) => {
    setCollapsedDocs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
      title: 'Statute Indexed',
      message: `${newDoc.title} added to the retrieval corpus.`
    });

    setTimeout(() => {
      setSaveSuccess(false);
      setShowAddModal(false);
      resetForm();
    }, 650);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 text-[var(--text-primary)]">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between pb-6 border-b border-[var(--border-subtle)] gap-4">
        <div className="space-y-3">
          <Badge variant="accent" className="px-3 py-1 tracking-wide uppercase">
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Primary Statute Store & Vector Index</span>
          </Badge>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-sans">
            Statutory{' '}
            <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 dark:from-blue-400 dark:via-cyan-400 dark:to-emerald-300 bg-clip-text text-transparent">
              Legal Corpus
            </span>
          </h1>

          <p className="text-xs sm:text-sm max-w-xl leading-relaxed text-[var(--text-secondary)]">
            Indexed primary Indian legal sources, sections, limitation periods, and statutory fee schedules used for deterministic RAG retrieval.
          </p>
        </div>

        <MagicButton
          variant="primary"
          size="md"
          icon={Plus}
          onClick={() => setShowAddModal(true)}
          className="self-start md:self-auto"
        >
          Add Custom Legal Document
        </MagicButton>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Indexed Acts / Statutes', value: documents.length },
          { label: 'Total Sections / Chunks', value: totalSections },
          { label: 'Primary Hierarchy', value: 'Tier 1 & 2' },
          { label: 'Retrieval Engine', value: 'BM25 + Tier' }
        ].map((metric) => (
          <Card key={metric.label} className="p-4 space-y-1">
            <span className="text-[11px] font-mono uppercase block text-[var(--text-muted)]">
              {metric.label}
            </span>
            <span className="text-xl font-bold font-mono text-[var(--text-primary)]">
              {metric.value}
            </span>
          </Card>
        ))}
      </div>

      {/* Search & Tier Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search indexed statutes, sections, keywords, or authorities"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search indexed statutes, sections, keywords, or authorities..."
            className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] pl-9 pr-4 py-2 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] transition-colors"
          />
        </div>

        <Select
          aria-label="Filter by priority tier"
          value={selectedTier}
          onChange={(e) => setSelectedTier(e.target.value)}
          containerClassName="sm:w-72"
        >
          <option value="all">All Priority Tiers</option>
          <option value="1">Tier 1: Official Laws and Statutes</option>
          <option value="2">Tier 2: Government Rules and Regulations</option>
          <option value="3">Tier 3: Government Notifications</option>
          <option value="4">Tier 4: Procedural Guidelines</option>
          <option value="5">Tier 5: Official Forms</option>
          <option value="6">Tier 6: Court Rules and Judgments</option>
        </Select>
      </div>

      {/* Document Listing or Empty State */}
      {filteredDocs.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Database className="w-8 h-8 text-[var(--text-muted)] mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              No matching statutory documents found
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Try clearing your search filter or index a custom statutory document.
            </p>
          </div>
          <MagicButton
            variant="secondary"
            size="sm"
            icon={RotateCcw}
            onClick={() => {
              setSearchQuery('');
              setSelectedTier('all');
            }}
          >
            Clear Search & Tier Filters
          </MagicButton>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredDocs.map((doc) => {
            const isCollapsed = !!collapsedDocs[doc.id];
            return (
              <Card key={doc.id} className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[var(--border-subtle)] gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-semibold text-base text-[var(--text-primary)]">{doc.title}</h2>
                      <Badge variant="accent">Tier {doc.tier}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Authority: {doc.authority} | Jurisdiction: {doc.jurisdiction}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-auto">
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      {doc.sections.length} {doc.sections.length === 1 ? 'Section' : 'Sections'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleDocExpanded(doc.id)}
                      aria-expanded={!isCollapsed}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <span>{isCollapsed ? 'Expand' : 'Collapse'}</span>
                      {isCollapsed ? (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="space-y-3">
                    {doc.sections.map((sec, sIdx) => (
                      <div
                        key={sIdx}
                        className="border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] rounded-lg p-4 space-y-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                            <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                            <span>
                              {sec.sectionNumber} {sec.clause ? `(${sec.clause})` : ''}: {sec.title}
                            </span>
                          </div>
                          <span className="text-xs font-mono text-[var(--text-muted)]">
                            Page {sec.pageNumber}
                          </span>
                        </div>

                        <p className="leading-relaxed pl-0 sm:pl-5 text-[var(--text-secondary)]">
                          {sec.content}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pl-0 sm:pl-5 pt-2.5 border-t border-[var(--border-subtle)] text-xs">
                          <div>
                            <span className="text-[var(--text-muted)]">Prescribed Fee: </span>
                            <span className="text-[var(--text-primary)]">{sec.fees}</span>
                          </div>
                          <div>
                            <span className="text-[var(--text-muted)]">Statutory Deadline: </span>
                            <span className="text-[var(--status-warning)] font-semibold">{sec.deadlines}</span>
                          </div>
                          <div>
                            <span className="text-[var(--text-muted)]">Filing Portal: </span>
                            <span className="text-[var(--text-primary)]">{sec.portal}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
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
        title="Add Legal Document to Knowledge Base"
        subtitle="Index custom statutes, notifications, or rules into local corpus storage"
        icon={Database}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleAddDocument} noValidate className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Document / Statute Title"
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
              label="Governing Authority"
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
              placeholder="e.g. Department of Revenue"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Priority Tier" value={tier} onChange={(e) => setTier(e.target.value)}>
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
            label="Statutory Provision Text (Chunk Content)"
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
              {saveSuccess ? 'Document Indexed' : 'Save & Index Document'}
            </MagicButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
