import React from 'react';
import { Card } from './ui/Card.jsx';

export const PrivacyPolicyView = () => {
  return (
    <article className="lexora-reading max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-12 text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] pb-10 space-y-6">
        <h1 className="lexora-display">Privacy & Data Governance Policy</h1>

        <p className="text-xs sm:text-sm text-[var(--text-muted)]">
          Effective Date: September 15, 2026. Ephemeral session governance, strict confidentiality, and zero data retention standards.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-2xl font-medium">
          1. Scope and Procedural Nature of Service
        </h2>
        <p className="leading-relaxed text-[var(--text-secondary)]">
          This Privacy Policy outlines how Lexora processes queries, handles user-uploaded statutory documents, and safeguards session integrity. This system operates as an informational retrieval tool designed to synthesize statutory provisions and procedural checklists.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-medium">
          2. Client Case Information and Query Processing
        </h2>
        <p className="leading-relaxed text-[var(--text-secondary)]">
          The application is engineered with a local-first privacy boundary:
        </p>
        <ul className="list-disc list-inside text-sm space-y-1.5 pl-2 text-[var(--text-secondary)]">
          <li>Queries submitted through the built-in deterministic engine are processed in client memory and local browser storage.</li>
          <li>No queries, document contents, or identifying case details are logged to third-party tracking or advertising networks.</li>
          <li>If you explicitly configure an external API credential, queries and retrieved document chunks are routed strictly through encrypted HTTPS endpoints according to the respective provider API privacy terms.</li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-medium">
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

      <section className="space-y-4">
        <h2 className="text-2xl font-medium">
          4. Document Uploads and Storage Retention
        </h2>
        <p className="leading-relaxed text-[var(--text-secondary)]">
          Statutory acts, circulars, or forms added to the Knowledge Base are stored locally within your browser sandbox (Web Storage API). You retain complete control to inspect, export, or purge custom uploaded documents at any time via the Corpus view.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-medium">
          5. Security and Cryptographic Standards
        </h2>
        <p className="leading-relaxed text-[var(--text-secondary)]">
          All network communications are secured using Transport Layer Security (TLS 1.3). No cookies, cross-site beacons, tracking pixels, or automated session replay recording tools are employed within this application.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-medium">
          6. Contact and Administrative Information
        </h2>
        <p className="leading-relaxed text-[var(--text-secondary)]">
          For technical questions or audit requests concerning data handling under this deployment, direct inquiries to the designated internal system administrator.
        </p>
      </section>

      <footer className="pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>Verified Document Version: PP-2026.09</span>
        <span>Status: Formally Enacted</span>
      </footer>
    </article>
  );
};
