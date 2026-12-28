import React, { useState, useEffect } from 'react';
import { Globe, Check, Shield, Server } from 'lucide-react';
import { Modal } from './ui/Modal.jsx';
import { Input } from './ui/FormControls.jsx';
import { Badge, Card } from './ui/Card.jsx';
import { MagicButton } from './magic/index.js';
import { useToast } from '../context/ToastContext.jsx';

export const DomainSettingsModal = ({ isOpen, onClose, currentDomain, onSaveDomain }) => {
  const { showToast } = useToast();
  const [domainInput, setDomainInput] = useState(currentDomain);
  const [error, setError] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDomainInput(currentDomain);
      setError('');
      setIsSaved(false);
    }
  }, [isOpen, currentDomain]);

  const handleSave = (e) => {
    e.preventDefault();
    const cleaned = domainInput.trim();
    if (!cleaned || /\s/.test(cleaned) || !cleaned.includes('.')) {
      setError('Enter a valid hostname without spaces (e.g. legal-rag.internal or counsel.firm.com).');
      return;
    }
    setError('');
    onSaveDomain(cleaned);
    setIsSaved(true);
    showToast({
      variant: 'success',
      title: 'Domain Updated',
      message: `Routing host set to ${cleaned}`
    });
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 650);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      titleId="domain-settings-modal-title"
      title="Custom Domain Configuration"
      subtitle="DNS Hostname, SSL Termination & Internal Routing"
      icon={Globe}
      badge={<Badge variant="accent">Gateway</Badge>}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSave} noValidate className="p-5 sm:p-6 space-y-5">
        <Input
          label="Production Hostname / Custom Domain"
          hint="Specify the fully qualified domain name (FQDN) assigned to this instance."
          error={error}
          value={domainInput}
          onChange={(e) => {
            setDomainInput(e.target.value);
            if (error) setError('');
          }}
          placeholder="e.g. legal-rag.internal or counsel.yourfirm.com"
          className="font-mono"
        />

        <Card className="p-3.5 space-y-2.5 text-xs font-mono bg-[var(--bg-surface-subtle)]">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)] font-sans font-medium text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <Server className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
              <span>DNS Verification Status</span>
            </span>
            <span className="text-[var(--status-success)] inline-flex items-center gap-1 font-semibold">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CNAME Propagated</span>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-0.5 text-[var(--text-muted)]">
            <div>
              <span className="block text-[11px] uppercase">Record</span>
              <span className="font-semibold text-[var(--text-primary)]">CNAME</span>
            </div>
            <div>
              <span className="block text-[11px] uppercase">Host</span>
              <span className="font-semibold text-[var(--text-primary)]">@ / legal</span>
            </div>
            <div>
              <span className="block text-[11px] uppercase">Target</span>
              <span className="font-semibold text-[var(--text-primary)]">cname.internal.legal</span>
            </div>
          </div>
        </Card>

        <Card className="flex items-center justify-between p-3.5 text-xs bg-[var(--bg-surface-subtle)]">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-[var(--status-success)] shrink-0" aria-hidden="true" />
            <div>
              <span className="font-semibold block text-[var(--text-primary)]">TLS 1.3 Encryption</span>
              <span className="text-[var(--text-muted)]">Automated Certificate Provisioning</span>
            </div>
          </div>
          <Badge variant="success">Active</Badge>
        </Card>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <MagicButton variant="secondary" size="md" onClick={onClose}>
            Cancel
          </MagicButton>
          <MagicButton type="submit" variant="primary" size="md" icon={isSaved ? Check : undefined}>
            {isSaved ? 'Domain Saved' : 'Save Domain Settings'}
          </MagicButton>
        </div>
      </form>
    </Modal>
  );
};
