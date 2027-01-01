import React, { useState, useMemo, useEffect } from 'react';
import {
  Printer,
  Copy,
  Check,
  Download,
  Edit3,
  Eye,
  Scale,
  Info
} from 'lucide-react';
import { MagicButton } from './magic/index.js';
import { Badge, Card } from './ui/Card.jsx';
import { Input, Textarea } from './ui/FormControls.jsx';
import { useToast } from '../context/ToastContext.jsx';

/**
 * Generates a court-ready pre-litigation legal notice based on synthesized RAG dossier data.
 * Supports live customizable party details, A4 legal bond preview, and print/PDF export.
 */
export const LegalNoticeDrafter = ({ responseData }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const detectedType = useMemo(() => {
    if (!responseData || !responseData.sources || responseData.sources.length === 0) {
      return 'general';
    }
    const docId = responseData.sources[0]?.documentId || '';
    if (docId.includes('ni-act')) return 'ni138';
    if (docId.includes('cpa')) return 'consumer';
    if (docId.includes('tpa')) return 'tenancy';
    if (docId.includes('tm')) return 'trademark';
    return 'general';
  }, [responseData]);

  const [noticeType, setNoticeType] = useState(detectedType);

  useEffect(() => {
    setNoticeType(detectedType);
  }, [detectedType]);

  // Editable party & advocate details (initialized with clearly labeled sample placeholders)
  const [senderName, setSenderName] = useState('Rajesh Sharma');
  const [senderAddress, setSenderAddress] = useState('Flat 402, Green Valley Enclave, Sector 62, Noida, Uttar Pradesh 201309');
  const [recipientName, setRecipientName] = useState('M/s Apex Commercial Enterprises Pvt. Ltd.');
  const [recipientAddress, setRecipientAddress] = useState('Corporate Towers, 5th Floor, Bandra-Kurla Complex, Mumbai, Maharashtra 400051');
  const [disputedAmount, setDisputedAmount] = useState('INR 85,000');
  const [advocateName, setAdvocateName] = useState('Adv. Priya K. Dewan');
  const [advocateBarCouncil] = useState('Bar Council of Delhi (Enrollment No. D/1482/2019)');
  const [advocateChamber, setAdvocateChamber] = useState('Chamber No. 418, Lawyers Block, High Court of Delhi, New Delhi 110003');
  const [noticeDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [referenceNo, setReferenceNo] = useState(
    () => `LEX/NOT/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`
  );

  const templateConfig = useMemo(() => {
    switch (noticeType) {
      case 'ni138':
        return {
          title: 'STATUTORY DEMAND NOTICE UNDER SECTION 138 OF THE NEGOTIABLE INSTRUMENTS ACT, 1881',
          dispatchMode: 'REGISTERED POST WITH ACKNOWLEDGMENT DUE (RPAD) & SPEED POST',
          statuteCite: 'Section 138 read with Section 142 of the Negotiable Instruments Act, 1881 (as amended)',
          complianceWindow: '15 (Fifteen) Days from the date of receipt of this notice',
          causeDescription: 'Dishonour of Cheque upon presentment with banker return memo marked "Funds Insufficient"',
          legalConsequence: 'Institution of Criminal Prosecution under Section 138 carrying imprisonment up to 2 years and fine up to twice the cheque amount'
        };
      case 'consumer':
        return {
          title: 'FORMAL LEGAL NOTICE FOR DEFICIENCY IN SERVICE AND PRODUCT DEFECT UNDER CONSUMER PROTECTION ACT, 2019',
          dispatchMode: 'REGISTERED POST WITH A.D. & SPEED POST / REGISTERED EMAIL',
          statuteCite: 'Section 35 read with Section 38 & Section 69 of the Consumer Protection Act, 2019',
          complianceWindow: '15 (Fifteen) Days from the date of receipt of this notice',
          causeDescription: 'Supplying defective industrial goods / deficiency in service and subsequent failure to rectify under statutory warranty',
          legalConsequence: 'Filing of formal consumer complaint before the competent District Consumer Disputes Redressal Commission claiming replacement, full refund, damages, and punitive costs'
        };
      case 'tenancy':
        return {
          title: 'NOTICE TO QUIT AND VACATE PREMISES UNDER SECTION 106 OF THE TRANSFER OF PROPERTY ACT, 1882',
          dispatchMode: 'REGISTERED POST WITH A.D. & SPEED POST & AFFIXATION',
          statuteCite: 'Section 106 read with Section 108(q) & Section 111 of the Transfer of Property Act, 1882',
          complianceWindow: '15 (Fifteen) Days expiring with the end of the tenancy month',
          causeDescription: 'Determination of tenancy due to non-payment of rent arrears and expiry of permissible occupation',
          legalConsequence: 'Institution of Civil Suit for Eviction, recovery of physical possession, mesne profits, and damages before the competent Civil Court'
        };
      case 'trademark':
        return {
          title: 'CEASE AND DESIST LEGAL NOTICE UNDER TRADE MARKS ACT, 1999',
          dispatchMode: 'REGISTERED POST WITH A.D. & SPEED POST',
          statuteCite: 'Section 21 read with Section 29 & Section 135 of the Trade Marks Act, 1999',
          complianceWindow: '7 (Seven) Days from the date of receipt of this notice',
          causeDescription: 'Unauthorised adoption, phonetic infringement, and passing off of identical deceptive trademark',
          legalConsequence: 'Filing of Notice of Opposition (Form TM-O) before the Trade Marks Registry and Commercial Court Injunction Suit'
        };
      default:
        return {
          title: 'FORMAL STATUTORY LEGAL NOTICE OF DEMAND',
          dispatchMode: 'REGISTERED POST WITH ACKNOWLEDGMENT DUE & SPEED POST',
          statuteCite: responseData?.sources?.[0]?.documentTitle || 'Applicable Statutory Provisions',
          complianceWindow: '15 (Fifteen) Days from receipt of this notice',
          causeDescription: 'Failure of contractual and statutory obligations causing civil injury and pecuniary loss',
          legalConsequence: 'Institution of competent statutory and civil court proceedings at your sole risk and costs'
        };
    }
  }, [noticeType, responseData]);

  const formattedNoticeText = useMemo(() => {
    const documentsList =
      responseData?.documentChecklist
        ?.map((d, i) => `    ${String.fromCharCode(65 + i)}. ${d.name} (${d.requiredType})`)
        .join('\n') || '    A. Relevant transactional receipts and statutory correspondences.';

    return `================================================================================
${templateConfig.title}
================================================================================
DISPATCHED VIA: ${templateConfig.dispatchMode}
REFERENCE NO: ${referenceNo}
DATED: ${noticeDate}

FROM:
${advocateName}, Advocate
${advocateBarCouncil}
Chamber Address: ${advocateChamber}

UNDER INSTRUCTIONS FROM AND ON BEHALF OF MY CLIENT:
${senderName}
Residing/Situated at: ${senderAddress}
(Hereinafter referred to as "My Client")

TO:
${recipientName}
Principal / Registered Office at: ${recipientAddress}
(Hereinafter referred to as "You / The Addressee")

SUBJECT: FORMAL STATUTORY DEMAND NOTICE UNDER ${templateConfig.statuteCite.toUpperCase()}

SIR / MADAM,

Under instructions from and on behalf of my client named above, I do hereby serve upon you the following Statutory Legal Notice:

1. That my Client is a law-abiding citizen / registered entity who entered into transactions in good faith, having fulfilled all reciprocal obligations without default.

2. That on relevant dates, you the Addressee entered into obligations involving the principal sum/consideration of ${disputedAmount}.

3. That despite receipt of due consideration and reminders, you have defaulted and committed statutory breaches, specifically: ${templateConfig.causeDescription}.

4. That by reason of your aforementioned wrongful defaults, my client has been subjected to severe pecuniary loss, mental agony, and disruption of lawful business.

5. That in accordance with ${templateConfig.statuteCite}, you are legally mandated to cure the default, discharge the statutory obligation, and pay the disputed sum of ${disputedAmount} together with interest and notice expenses.

NOW THEREFORE, I, on behalf of my Client, hereby call upon you to comply with the following demands within ${templateConfig.complianceWindow}:
    a) Pay the principal disputed sum of ${disputedAmount} to my Client;
    b) Cure and rectify all statutory defects and contractual breaches;
    c) Pay a sum of INR 5,500 towards the professional expenses of this Legal Notice.

TAKE NOTICE that in the event of your failure to comply with the requisitions of this notice within the stipulated window of ${templateConfig.complianceWindow}, my Client has given me peremptory instructions to initiate ${templateConfig.legalConsequence}, holding you fully liable for all consequent legal costs, interest, and damages.

A copy of this notice is retained in my chamber records for production before the competent Court / Adjudicatory Authority.

SCHEDULE OF RELIED DOCUMENTS / ANNEXURES PRESERVED:
${documentsList}

Yours faithfully,

[Signature & Seal]
${advocateName}
Advocate for the Client
Enrollment No: ${advocateBarCouncil}`;
  }, [
    templateConfig,
    referenceNo,
    noticeDate,
    advocateName,
    advocateBarCouncil,
    advocateChamber,
    senderName,
    senderAddress,
    recipientName,
    recipientAddress,
    disputedAmount,
    responseData
  ]);

  const handleCopyNotice = async () => {
    try {
      await navigator.clipboard.writeText(formattedNoticeText);
      setCopied(true);
      showToast({
        variant: 'success',
        title: 'Notice Copied',
        message: 'Formal legal notice text copied to clipboard.'
      });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast({ variant: 'error', title: 'Copy Failed', message: 'Clipboard access was denied.' });
    }
  };

  const handleDownloadTxt = () => {
    const file = new Blob([formattedNoticeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const element = document.createElement('a');
    element.href = url;
    element.download = `Legal_Notice_${referenceNo.replace(/\//g, '_')}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(url);
    showToast({
      variant: 'success',
      title: 'Download Started',
      message: `Saved ${element.download}`
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const noticeTemplates = [
    { id: 'ni138', label: 'Section 138 NI Act (Cheque)' },
    { id: 'consumer', label: 'Consumer Notice (CPA 2019)' },
    { id: 'tenancy', label: 'Section 106 Tenancy Notice' },
    { id: 'trademark', label: 'Trade Mark Cease & Desist' },
    { id: 'general', label: 'General Statutory Notice' }
  ];

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <Card className="p-4 bg-[var(--bg-surface-subtle)] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Scale className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h3 className="font-bold text-sm tracking-tight text-[var(--text-primary)]">
              Procedural Legal Notice & Pleading Drafter
            </h3>
            <Badge variant="accent">Editable notice draft</Badge>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Synthesized from statutory citations, party averments, and compliance timelines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MagicButton
            variant={isEditMode ? 'primary' : 'secondary'}
            size="sm"
            icon={isEditMode ? Eye : Edit3}
            onClick={() => setIsEditMode((prev) => !prev)}
          >
            {isEditMode ? 'Done Editing' : 'Edit Parties & Facts'}
          </MagicButton>

          <MagicButton
            variant="secondary"
            size="sm"
            icon={copied ? Check : Copy}
            onClick={handleCopyNotice}
          >
            {copied ? 'Copied' : 'Copy Text'}
          </MagicButton>

          <MagicButton variant="secondary" size="sm" icon={Download} onClick={handleDownloadTxt}>
            Download .txt
          </MagicButton>

          <MagicButton variant="primary" size="sm" icon={Printer} onClick={handlePrint}>
            Print / PDF
          </MagicButton>
        </div>
      </Card>

      {/* Template Switcher + Sample Notice Banner */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Statutory notice templates">
          <span className="text-xs font-mono text-[var(--text-muted)] mr-1">Template:</span>
          {noticeTemplates.map((t) => {
            const active = noticeType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => setNoticeType(t.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-800 dark:border-blue-500 font-semibold'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface-subtle)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] rounded-md px-3 py-2">
          <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
          <span>
            Sample party and advocate details are pre-filled for preview. Select{' '}
            <strong className="text-[var(--text-primary)]">Edit Parties & Facts</strong> above to substitute real names, addresses, and claim amounts before printing.
          </span>
        </div>
      </div>

      {/* Party Customizer Form */}
      {isEditMode && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              Customize Pleading Parties, Reference & Advocate Details
            </h4>
            <span className="text-xs text-[var(--text-muted)]">Updates preview in real time</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <Input
                label="Client / Sender (Complainant) Name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
              <Textarea
                label="Client Address"
                rows={2}
                value={senderAddress}
                onChange={(e) => setSenderAddress(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <Input
                label="Addressee / Opposite Party Name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
              <Textarea
                label="Addressee Registered Address"
                rows={2}
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
              />
            </div>

            <Input
              label="Principal Disputed Amount / Claim"
              value={disputedAmount}
              onChange={(e) => setDisputedAmount(e.target.value)}
            />

            <Input
              label="Notice Reference Number"
              className="font-mono"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
            />

            <Input
              label="Advocate Name"
              value={advocateName}
              onChange={(e) => setAdvocateName(e.target.value)}
            />

            <Input
              label="Chambers / Office Address"
              value={advocateChamber}
              onChange={(e) => setAdvocateChamber(e.target.value)}
            />
          </div>
        </Card>
      )}

      {/* Printable A4 Legal Bond Paper Preview (always paper-white for authentic print fidelity) */}
      <div
        id="printableLegalNotice"
        className="legal-pleading-canvas bg-white text-slate-900 border border-slate-300 rounded-lg p-6 sm:p-10 shadow-md space-y-6 max-w-4xl mx-auto font-serif leading-relaxed text-sm"
      >
        {/* Advocate Letterhead */}
        <div className="border-b-2 border-slate-900 pb-5 text-center space-y-1">
          <div className="text-xl sm:text-2xl font-bold tracking-wider font-serif text-slate-950 uppercase">
            {advocateName}
          </div>
          <div className="text-xs font-sans tracking-wide text-slate-700 font-semibold">
            ADVOCATE, HIGH COURT & DISTRICT COURTS
          </div>
          <div className="text-xs font-sans text-slate-600">{advocateBarCouncil}</div>
          <div className="text-xs font-sans text-slate-600">Chambers: {advocateChamber}</div>
        </div>

        {/* Reference and Tracking */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-sans pt-1 border-b border-slate-200 pb-3 gap-2">
          <div>
            <span className="font-bold">REF NO:</span>{' '}
            <span className="font-mono text-slate-800">{referenceNo}</span>
          </div>
          <div className="font-semibold text-blue-900 uppercase tracking-wide text-[11px]">
            DISPATCHED VIA: {templateConfig.dispatchMode}
          </div>
          <div>
            <span className="font-bold">DATE:</span>{' '}
            <span className="font-mono text-slate-800">{noticeDate}</span>
          </div>
        </div>

        {/* Memo of Parties */}
        <div className="space-y-4 font-sans text-xs">
          <div>
            <span className="font-bold uppercase tracking-wider block text-slate-800 mb-1">
              TO (THE ADDRESSEE / OPPOSITE PARTY):
            </span>
            <div className="pl-4 border-l-2 border-slate-300 space-y-0.5 text-slate-900">
              <div className="font-bold">{recipientName}</div>
              <div className="text-slate-700">{recipientAddress}</div>
            </div>
          </div>

          <div>
            <span className="font-bold uppercase tracking-wider block text-slate-800 mb-1">
              UNDER INSTRUCTIONS FROM AND ON BEHALF OF MY CLIENT:
            </span>
            <div className="pl-4 border-l-2 border-slate-300 space-y-0.5 text-slate-900">
              <div className="font-bold">{senderName}</div>
              <div className="text-slate-700">{senderAddress}</div>
              <div className="text-xs text-slate-600 italic">(Hereinafter referred to as "My Client")</div>
            </div>
          </div>
        </div>

        {/* Title Banner */}
        <div className="text-center py-3 px-2 border-y-2 border-slate-900 font-sans my-4 bg-slate-50">
          <h2 className="font-bold text-xs sm:text-sm tracking-wide text-slate-950 uppercase leading-snug">
            {templateConfig.title}
          </h2>
          <div className="text-xs font-semibold text-blue-900 mt-1">
            MANDATORY COMPLIANCE WINDOW: {templateConfig.complianceWindow.toUpperCase()}
          </div>
        </div>

        {/* Body Paragraphs */}
        <div className="space-y-4 text-justify font-serif text-sm leading-relaxed text-slate-900">
          <p className="font-sans text-xs font-semibold">SIR / MADAM,</p>

          <p>
            Under instructions from and on behalf of my client named above, I do hereby serve upon you this formal Statutory Legal Notice and state as under:
          </p>

          <ol className="list-decimal pl-6 space-y-3">
            <li>
              <strong>Bona Fide Transaction:</strong> That my Client is a respectable and law-abiding party who engaged with you, the Addressee, in ordinary course of commercial dealings, having promptly fulfilled all agreed terms, statutory conditions, and financial obligations without failure or default.
            </li>
            <li>
              <strong>Factual Genesis & Consideration:</strong> That in the course of the aforementioned transaction, you, the Addressee, undertook specific binding legal commitments involving the principal sum / consideration of <strong>{disputedAmount}</strong>, for which valid receipts, invoices, and bank transaction instruments were issued.
            </li>
            <li>
              <strong>Breach & Statutory Default:</strong> That contrary to statutory warranties and express undertakings, you, the Addressee, committed grave and continuing default, to wit: <em>{templateConfig.causeDescription}</em>. Despite repeated verbal requests and written requisitions by my client, you neglected, avoided, and refused to perform your statutory obligations.
            </li>
            <li>
              <strong>Pecuniary Injury & Harassment:</strong> That by virtue of your illegal, arbitrary, and wrongful conduct, my Client has been subjected to severe pecuniary loss, mental agony, commercial disruption, and financial hardship, for which you are jointly and severally liable under the law of the land.
            </li>
            <li>
              <strong>Statutory Liability & Precedence:</strong> That under the mandatory provisions of <strong>{templateConfig.statuteCite}</strong>, you have incurred clear statutory liability, and no further indulgence can be granted in respect of the default.
            </li>
          </ol>

          <div className="my-6 p-4 border-2 border-slate-900 bg-slate-50 font-sans text-xs space-y-2">
            <div className="font-bold text-slate-950 uppercase tracking-wide">
              MANDATORY REQUISITIONS & DEMAND:
            </div>
            <p className="text-slate-800">
              NOW THEREFORE, I, on behalf of my Client, hereby call upon you to comply with the following demands within <strong>{templateConfig.complianceWindow}</strong>:
            </p>
            <div className="space-y-1.5 pl-4 font-medium text-slate-900">
              <div>(a) Immediately pay / refund the principal sum of <strong>{disputedAmount}</strong> to my Client via Demand Draft or verified RTGS;</div>
              <div>(b) Rectify, perform, and discharge all pending statutory defects and contractual obligations;</div>
              <div>(c) Pay an amount of <strong>INR 5,500/-</strong> towards the professional fee and miscellaneous expenses of this Legal Notice.</div>
            </div>
          </div>

          <p className="font-sans text-xs leading-relaxed text-slate-800 font-medium">
            <strong>TAKE NOTICE</strong> that in the event of your failure to strictly comply with the aforesaid demands within the stipulated window of <strong>{templateConfig.complianceWindow}</strong>, my Client has given me peremptory instructions to initiate <strong>{templateConfig.legalConsequence}</strong>, without any further notice or reference to you, in which event you shall be held solely responsible for all consequential costs, interest, and punitive damages.
          </p>

          <p className="text-xs text-slate-600 italic">
            A copy of this Legal Notice is retained in my chamber records for production before the competent Court / Tribunal as proof of statutory notice under law.
          </p>
        </div>

        {/* Schedule of Relied Annexures */}
        <div className="pt-4 border-t border-slate-300 font-sans text-xs space-y-2">
          <div className="font-bold text-slate-900 uppercase tracking-wider text-xs">
            SCHEDULE OF RELIED DOCUMENTS PRESERVED IN EVIDENCE:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
            {responseData?.documentChecklist?.slice(0, 4).map((doc, idx) => (
              <div key={idx} className="flex items-start gap-2 bg-slate-50 p-2.5 rounded border border-slate-200">
                <span className="font-bold text-slate-900">{String.fromCharCode(65 + idx)}.</span>
                <div>
                  <div className="font-semibold text-slate-900">{doc.name}</div>
                  <div className="text-[11px] text-slate-600">{doc.requiredType}</div>
                </div>
              </div>
            )) || (
              <div className="text-slate-600 italic">
                Relevant invoices, receipts, and communications appended.
              </div>
            )}
          </div>
        </div>

        {/* Signature Block */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-start sm:items-end text-xs font-sans text-slate-900 gap-6">
          <div className="space-y-1">
            <div className="font-semibold text-slate-700">Client Authorization:</div>
            <div className="w-44 border-b border-slate-400 pt-6" />
            <div className="font-bold">{senderName}</div>
            <div className="text-[11px] text-slate-600">Complainant / Authorizing Client</div>
          </div>

          <div className="sm:text-right space-y-1">
            <div className="font-semibold text-slate-700">Yours Faithfully,</div>
            <div className="w-48 border-b border-slate-400 pt-6 sm:ml-auto" />
            <div className="font-bold text-sm">{advocateName}</div>
            <div className="text-xs text-slate-700">Advocate for the Client</div>
            <div className="text-[11px] text-slate-600">{advocateBarCouncil}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
