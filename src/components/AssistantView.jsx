import React, { useState, useEffect, useRef } from 'react';
import {
  Scale,
  Search,
  Key,
  RotateCcw,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { ragEngine } from '../services/ragEngine.js';
import { AgentTrace } from './AgentTrace.jsx';
import { DossierPane } from './DossierPane.jsx';
import { MagicButton } from './magic/index.js';
import { Badge, Card } from './ui/Card.jsx';
import { Input, Textarea } from './ui/FormControls.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const AssistantView = ({ selectedScenarioQuery, onClearSelectedQuery }) => {
  const { showToast } = useToast();
  const [query, setQuery] = useState(selectedScenarioQuery || '');
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [validationError, setValidationError] = useState('');
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const timersRef = useRef([]);
  const lastAutoQueryRef = useRef('');

  const presetScenarios = [
    {
      label: 'Consumer Dispute',
      query:
        'Purchased a defective laptop worth 85,000 INR from an online merchant in Mumbai. The merchant refuses repair or replacement despite active statutory warranty. What is the procedure to file a complaint?'
    },
    {
      label: 'Cheque Dishonour',
      query:
        "Received a cheque of 4,50,000 INR from a business partner which was dishonoured by the bank with memo 'Funds Insufficient'. How do I issue a legal notice and prosecute under Section 138?"
    },
    {
      label: 'Trademark Conflict',
      query:
        'A competitor in Bengaluru has started using a brand logo phonetically identical to my registered medical device trademark. What urgent injunction procedure applies?'
    }
  ];

  const clearTraceTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTraceTimers();
  }, []);

  const handleExecuteQuery = async (queryText) => {
    const q = (queryText ?? query).trim();
    if (!q) {
      setValidationError('Please describe your factual situation or select a sample scenario.');
      return;
    }

    setValidationError('');
    setErrorMsg('');
    setIsLoading(true);
    setActiveStepIndex(0);
    setResponse(null);
    clearTraceTimers();

    timersRef.current = [
      setTimeout(() => setActiveStepIndex(1), 220),
      setTimeout(() => setActiveStepIndex(2), 480),
      setTimeout(() => setActiveStepIndex(3), 760)
    ];

    try {
      const result = await ragEngine.processQuery(q, apiKey.trim() || null);
      setResponse(result);
      setActiveStepIndex(4);
      showToast({
        variant: 'success',
        title: 'Your guidance is ready',
        message: 'Review the steps, checklist, and supporting sources.'
      });
    } catch (err) {
      console.error('Agent execution failed', err);
      const message = err?.message || 'Unable to process query against the statutory corpus.';
      setErrorMsg(message);
      showToast({
        variant: 'error',
        title: 'Analysis Failed',
        message
      });
    } finally {
      clearTraceTimers();
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedScenarioQuery && lastAutoQueryRef.current !== selectedScenarioQuery) {
      lastAutoQueryRef.current = selectedScenarioQuery;
      setQuery(selectedScenarioQuery);
      handleExecuteQuery(selectedScenarioQuery);
      onClearSelectedQuery?.();
    }
  }, [selectedScenarioQuery]);

  const traceSteps = [
    {
      title: 'Query Analysis & Fact Extraction',
      detail: 'Extract legal domain, user objective, parties, jurisdiction, and procedural stage.',
      metadata: 'Step 1'
    },
    {
      title: 'Hierarchical Statutory Search',
      detail: 'Querying indexed acts prioritizing Tier 1 Statutes and Tier 2 Regulations.',
      metadata: 'Steps 2 & 3'
    },
    {
      title: 'Conflict Detection & Verification',
      detail: 'Checking cross-statutory limitation periods, deadlines, and authority jurisdiction.',
      metadata: 'Step 3'
    },
    {
      title: '10-Step Procedural Dossier Formulation',
      detail: 'Generating step cards, interactive checklist, and source-grounded citations.',
      metadata: 'Steps 4–10'
    }
  ];

  const handleReset = () => {
    clearTraceTimers();
    lastAutoQueryRef.current = '';
    setQuery('');
    setResponse(null);
    setErrorMsg('');
    setValidationError('');
    setActiveStepIndex(0);
  };

  return (
    <div className="lexora-workspace min-h-[calc(100dvh-5rem)] lg:h-[calc(100dvh-5rem)] flex flex-col lg:flex-row lg:overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Left Pane: Query Input, Scenarios & Agent Trace */}
      <div className="w-full lg:w-[36%] border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col lg:h-full lg:overflow-hidden">
        {/* Workspace Header */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md border border-blue-700 dark:border-blue-800 bg-blue-700 dark:bg-blue-950/80 text-white dark:text-blue-400 flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm font-bold tracking-tight truncate">Your legal question</h1>
                <Badge variant="success">Source references</Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                Describe what happened. Explore what comes next.
              </p>
            </div>
          </div>

          <MagicButton
            variant="ghost"
            size="sm"
            icon={Key}
            onClick={() => setShowApiKeyInput((prev) => !prev)}
            aria-expanded={showApiKeyInput}
          >
            {showApiKeyInput ? 'Hide Key' : 'API Key'}
          </MagicButton>
        </div>

        {/* Scrollable Left Body */}
        <div data-lenis-prevent className="flex-1 overflow-y-auto p-5 space-y-5">
          {showApiKeyInput && (
            <Card className="p-3.5 bg-[var(--bg-surface-subtle)]">
              <Input
                type="password"
                label="Gemini API Key (Optional)"
                hint="Built-in deterministic statutory engine runs locally by default."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter Gemini API key..."
                className="font-mono"
              />
            </Card>
          )}

          {/* Quick Preset Scenario Chips */}
          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
              Try an example
            </span>
            <div className="flex flex-wrap gap-1.5">
              {presetScenarios.map((sc, idx) => (
                <MagicButton
                  key={idx}
                  variant="secondary"
                  size="sm"
                  icon={Sparkles}
                  onClick={() => {
                    setQuery(sc.query);
                    handleExecuteQuery(sc.query);
                  }}
                >
                  {sc.label}
                </MagicButton>
              ))}
            </div>
          </div>

          {/* Factual Query Form Card */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Describe your situation
              </span>
              {query && (
                <MagicButton variant="ghost" size="sm" icon={RotateCcw} onClick={handleReset}>
                  Reset
                </MagicButton>
              )}
            </div>

            <Textarea
              rows={5}
              aria-label="Describe your situation"
              value={query}
              error={validationError}
              onChange={(e) => {
                setQuery(e.target.value);
                if (validationError) setValidationError('');
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isLoading) {
                  e.preventDefault();
                  handleExecuteQuery();
                }
              }}
              placeholder="What happened? Include your city, important dates, and what you would like to resolve."
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Press{' '}
                <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-[11px]">
                  Ctrl+Enter
                </kbd>{' '}
                to run
              </span>

              <MagicButton
                variant="primary"
                size="md"
                loading={isLoading}
                onClick={() => handleExecuteQuery()}
                disabled={isLoading || !query.trim()}
                icon={Search}
              >
                {isLoading ? 'Preparing your guidance…' : 'Get guidance'}
              </MagicButton>
            </div>
          </Card>

          {/* Error Feedback Banner */}
          {errorMsg && (
            <Card
              role="alert"
              className="p-3.5 border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2 text-xs text-[var(--status-danger)]">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Analysis Interrupted</p>
                  <p className="text-[var(--text-secondary)] mt-0.5">{errorMsg}</p>
                </div>
              </div>
              <MagicButton
                variant="secondary"
                size="sm"
                onClick={() => handleExecuteQuery()}
              >
                Retry
              </MagicButton>
            </Card>
          )}

          {response && <a href="#guidance-results" className="lexora-text-button lg:hidden">View your guidance ↓</a>}
          {/* Execution Trace */}
          <details className="rounded-xl border border-[var(--border-subtle)] p-4"><summary className="cursor-pointer font-semibold text-sm">How your question is processed</summary>
          <AgentTrace
            steps={traceSteps}
            activeStepIndex={activeStepIndex}
            isRunning={isLoading}
          />
          </details>

          {/* Statutory Grounding Notice */}
          <Card className="p-3.5 bg-[var(--bg-surface-subtle)] text-xs space-y-1">
            <p className="font-semibold text-[var(--text-primary)]">Statutory Grounding Notice</p>
            <p className="text-[var(--text-muted)] leading-relaxed">
              Outputs are derived strictly from retrieved primary instruments. When provisions are missing, the engine issues verification disclaimers rather than fabricating steps.
            </p>
          </Card>
        </div>
      </div>

      {/* Right Pane: Live Dossier & Document Inspector */}
      <div id="guidance-results" tabIndex={-1} className="min-w-0 flex-1 lg:h-full lg:overflow-hidden p-3 sm:p-5 bg-[var(--bg-canvas)]">
        <DossierPane
          responseData={response}
          isLoading={isLoading}
          onSelectScenario={(q) => {
            setQuery(q);
            handleExecuteQuery(q);
          }}
        />
      </div>
    </div>
  );
};
