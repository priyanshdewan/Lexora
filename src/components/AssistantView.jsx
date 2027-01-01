import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { ragEngine } from '../services/ragEngine.js';
import { AgentTrace } from './AgentTrace.jsx';
import { DossierPane } from './DossierPane.jsx';
import { MagicButton } from './magic/index.js';
import { AskBox } from './AskBox.jsx';
import { useLenisControls } from './smooth/LenisProvider.jsx';
import { SITUATIONS } from '../data/situations.js';
import { Input } from './ui/FormControls.jsx';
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

  const resultsRef = useRef(null);
  const { scrollTo } = useLenisControls();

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
      setValidationError('Describe what happened first, or pick an example below.');
      return;
    }

    setValidationError('');
    setErrorMsg('');
    setIsLoading(true);
    setActiveStepIndex(0);
    setResponse(null);
    clearTraceTimers();
    scrollTo(0, { immediate: true });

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
        title: 'No guidance yet',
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
      title: 'Reading your question',
      detail: 'Finding the kind of dispute and what you need.'
    },
    {
      title: 'Searching the legal library',
      detail: 'Acts first, then rules and regulations.'
    },
    {
      title: 'Checking for contradictions',
      detail: 'Comparing deadlines and where to file.'
    },
    {
      title: 'Writing your guidance',
      detail: 'Steps, checklist, sources and a draft notice.'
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

  const ask = (text) => {
    setQuery(text);
    handleExecuteQuery(text);
  };

  const started = isLoading || response;

  // On narrow screens the question sits above the results, so bring the results into view.
  useEffect(() => {
    if (response && window.matchMedia('(max-width: 1023px)').matches) {
      scrollTo(resultsRef.current, { offset: -72 });
    }
  }, [response]);

  const askBox = (
    <AskBox
      value={query}
      error={validationError}
      loading={isLoading}
      rows={started ? 4 : 3}
      onSubmit={() => handleExecuteQuery()}
      onChange={(text) => {
        setQuery(text);
        if (validationError) setValidationError('');
      }}
    >
      {started ? <span /> : null}
    </AskBox>
  );

  const keySettings = (
    <div>
      <button type="button" className="lexora-link text-sm" aria-expanded={showApiKeyInput} onClick={() => setShowApiKeyInput((prev) => !prev)}>
        {showApiKeyInput ? 'Hide Gemini key' : 'Use your own Gemini key'}
      </button>
      {showApiKeyInput && (
        <Input
          type="password"
          label="Gemini API key (optional)"
          hint="Without a key, Lexora uses its built-in engine on this device."
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          containerClassName="mt-2 max-w-md"
        />
      )}
    </div>
  );

  const errorNotice = errorMsg && (
    <div role="alert" className="flex items-start gap-3 rounded-lg p-4 border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-sm">
      <AlertCircle className="w-4 h-4 mt-1 shrink-0 text-[var(--status-danger)]" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-[var(--status-danger)]">Your guidance could not be prepared</p>
        <p className="text-[var(--text-secondary)] mt-1 break-words">{errorMsg}</p>
      </div>
      <MagicButton variant="secondary" size="sm" onClick={() => handleExecuteQuery()}>Try again</MagicButton>
    </div>
  );

  if (!started) {
    return (
      <div className="lexora-wrap py-16 sm:py-24">
        <div className="max-w-3xl mx-auto">
          <h1 className="lexora-display">What happened?</h1>
          <p className="lexora-lede mt-6 mb-9">Write it the way you would tell a friend. Dates, amounts and your city all help.</p>
          {askBox}
          <div className="mt-3">{keySettings}</div>
          {errorNotice && <div className="mt-6">{errorNotice}</div>}

          <h2 className="mt-16 mb-4 text-lg font-medium">Or try an example</h2>
          <ul>
            {SITUATIONS.map((item) => (
              <li key={item.title} className="border-t border-[var(--border-subtle)] last:border-b">
                <button type="button" onClick={() => ask(item.query)} className="group w-full py-4 flex flex-wrap items-baseline justify-between gap-x-6 text-left cursor-pointer">
                  <span className="text-lg transition-transform duration-500 ease-[var(--ease-out)] group-hover:translate-x-2">{item.title}</span>
                  <span className="text-sm text-[var(--text-muted)]">{item.law}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-sm text-[var(--text-muted)] max-w-[60ch]">
            Guidance comes only from the documents in Legal sources. If they do not cover your question, Lexora tells you.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="lexora-wrap guidance">
      <aside className="guidance-side space-y-6" aria-label="Your question" data-lenis-prevent data-noprint="true">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-medium">Your question</h1>
          <MagicButton variant="ghost" size="sm" onClick={handleReset} disabled={isLoading}>Start over</MagicButton>
        </div>
        {askBox}
        {errorNotice}
        <AgentTrace steps={traceSteps} activeStepIndex={activeStepIndex} isRunning={isLoading} />
        {keySettings}
      </aside>
      <div id="guidance-results" ref={resultsRef} tabIndex={-1} className="min-w-0 outline-none">
        <DossierPane responseData={response} isLoading={isLoading} />
      </div>
    </div>
  );
};
