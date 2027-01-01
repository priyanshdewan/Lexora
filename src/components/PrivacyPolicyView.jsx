import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Badge, Card } from './ui/Card.jsx';

export const PrivacyPolicyView = () => {
  return (
    <article className="lexora-reading max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8 text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] pb-6 space-y-3">
        <Badge variant="accent" className="px-3 py-1 tracking-wide uppercase">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Governance & Compliance Protocol</span>
        </Badge>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-sans">
          Privacy & Data{' '}
          <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 dark:from-blue-400 dark:via-cyan-400 dark:to-emerald-300 bg-clip-text text-transparent">
            Governance Policy
          </span>
        </h1>

        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Effective Date: September 15, 2026. Ephemeral session governance, strict confidentiality, and zero data retention standards.
        </p>
      </header>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold border-l-2 border-[var(--accent-primary)] pl-3">
          1. Scope and Procedural Nature of Service
        </h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          This Privacy Policy outlines how Lexora processes queries, handles user-uploaded statutory documents, and safeguards session integrity. This system operates as an informational retrieval tool designed to synthesize statutory provisions and procedural checklists.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold border-l-2 border-[var(--accent-primary)] pl-3">
          2. Client Case Information and Query Processing
        </h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          The application is engineered with a local-first privacy boundary:
        </p>
        <ul className="list-disc list-inside text-sm space-y-1.5 pl-2 text-[var(--text-secondary)]">
          <li>Queries submitted through the built-in deterministic engine are processed in client memory and local browser storage.</li>
          <li>No queries, document contents, or identifying case details are logged to third-party tracking or advertising networks.</li>
          <li>If you explicitly configure an external API credential, queries and retrieved document chunks are routed strictly through encrypted HTTPS endpoints according to the respective provider API privacy terms.</li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold border-l-2 border-[var(--accent-primary)] pl-3">
          3. Non-Attorney Client Privilege Clarification
        </h2>
        <Card className="p-4 border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-sm space-y-1.5">
          <p className="font-semibold text-[var(--status-warning)]">
            Important Notice on Legal Privilege:
          </p>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Communications submitted through this assistant do NOT create an attorney-client relationship and are not protected by attorney-client privilege or work product confidentiality doctrines. Users should redact sensitive personal identifiers (such as national identity numbers or private bank credentials) prior to submitting queries.
          </p>
        </Card>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold border-l-2 border-[var(--accent-primary)] pl-3">
          4. Document Uploads and Storage Retention
        </h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Statutory acts, circulars, or forms added to the Knowledge Base are stored locally within your browser sandbox (Web Storage API). You retain complete control to inspect, export, or purge custom uploaded documents at any time via the Corpus view.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold border-l-2 border-[var(--accent-primary)] pl-3">
          5. Security and Cryptographic Standards
        </h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          All network communications are secured using Transport Layer Security (TLS 1.3). No cookies, cross-site beacons, tracking pixels, or automated session replay recording tools are employed within this application.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold border-l-2 border-[var(--accent-primary)] pl-3">
          6. Contact and Administrative Information
        </h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          For technical questions or audit requests concerning data handling under this deployment, direct inquiries to the designated internal system administrator.
        </p>
      </section>

      <footer className="pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
        <span>Verified Document Version: PP-2026.09</span>
        <span>Status: Formally Enacted</span>
      </footer>
    </article>
  );
};
