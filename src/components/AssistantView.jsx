import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { askQuestion } from '../services/api.js';
import { AgentTrace } from './AgentTrace.jsx';
import { DossierPane } from './DossierPane.jsx';
import { MagicButton } from './magic/index.js';
import { AskBox } from './AskBox.jsx';
import { useLenisControls } from './smooth/LenisProvider.jsx';
import { SITUATIONS } from '../data/situations.js';
import { Input } from './ui/FormControls.jsx';

export const AssistantView = ({ selectedScenarioQuery, onClearSelectedQuery }) => {
  const [query, setQuery] = useState(selectedScenarioQuery || '');
  const [eventDate, setEventDate] = useState('');
  const [state, setState] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [validationError, setValidationError] = useState('');
  const requestRef = useRef(null);
  const lastAutoQueryRef = useRef('');

  const resultsRef = useRef(null);
  const { scrollTo } = useLenisControls();

  // Leaving the page stops the request. Coming back to it (React also does this once in development) asks again.
  useEffect(() => () => {
    requestRef.current?.abort();
    lastAutoQueryRef.current = '';
  }, []);

  const handleExecuteQuery = async (queryText) => {
    const q = (queryText ?? query).trim();
    if (q.length < 3) {
      setValidationError('Describe what happened first, or pick an example below.');
      return;
    }

    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    setValidationError('');
    setErrorMsg('');
    setIsLoading(true);
    setResponse(null);
    scrollTo(0, { immediate: true });

    try {
      const result = await askQuestion({ query: q, eventDate, state: state.trim() }, request.signal);
      setResponse(result);
    } catch (err) {
      if (request.signal.aborted) return;
      setErrorMsg(err.message);
    } finally {
      if (requestRef.current === request) setIsLoading(false);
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

  const handleReset = () => {
    requestRef.current?.abort();
    setIsLoading(false);
    lastAutoQueryRef.current = '';
    setQuery('');
    setResponse(null);
    setErrorMsg('');
    setValidationError('');
    setEventDate('');
    setState('');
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

  const details = (
    <div>
      <button type="button" className="lexora-link text-sm" aria-expanded={showDetails} onClick={() => setShowDetails((prev) => !prev)}>
        {showDetails ? 'Hide date and state' : 'Add a date or state'}
      </button>
      {showDetails && (
        <div className="mt-4 grid gap-4 max-w-md">
          <Input
            type="date"
            label="When it happened"
            hint="Lexora uses the law in force on this day. Left empty, it uses today."
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
          <Input
            label="State or union territory"
            hint="Leaves out sources that apply only to other states."
            placeholder="e.g. Maharashtra"
            maxLength={60}
            value={state}
            onChange={(e) => setState(e.target.value)}
          />
        </div>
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
          <div className="mt-3">{details}</div>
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
        <AgentTrace steps={response?.trace ?? []} isRunning={isLoading} />
        {details}
      </aside>
      <div id="guidance-results" ref={resultsRef} tabIndex={-1} className="min-w-0 outline-none">
        <p role="status" className="sr-only">
          {response ? (response.dossier.isInsufficient ? 'The library does not answer this question.' : 'Your guidance is ready.') : ''}
        </p>
        <DossierPane dossier={response?.dossier} isLoading={isLoading} />
      </div>
    </div>
  );
};
