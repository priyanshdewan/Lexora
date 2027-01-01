import React from 'react';

export const DocumentChecklist = ({ documents = [], checked, onToggle }) => (
  <div>
    {documents.map((doc, idx) => {
      const isChecked = Boolean(checked[idx]);
      return (
        <button
          key={idx}
          type="button"
          aria-pressed={isChecked}
          onClick={() => onToggle(idx)}
          className="w-full flex items-start gap-4 py-4 text-left cursor-pointer border-b border-[var(--border-subtle)]"
        >
          <span className="check-box" aria-hidden="true">
            <svg viewBox="0 0 14 14" width="14" height="14"><path d="M2.5 7.5 5.7 10.5 11.5 3.8" pathLength="1" /></svg>
          </span>
          <span className={`min-w-0 transition-opacity duration-300 ${isChecked ? 'opacity-55' : ''}`}>
            <span className="block font-medium">{doc.name}</span>
            <span className="block text-sm text-[var(--text-secondary)]">{doc.requiredType}. {doc.why}.</span>
            <span className="block text-sm text-[var(--text-muted)]">Goes to: {doc.submitTo}</span>
          </span>
        </button>
      );
    })}
  </div>
);

export const ActionPlan = ({ plan }) => (
  <div className="grid md:grid-cols-3 gap-8">
    {[
      { label: 'Today', items: plan?.today },
      { label: 'After you submit', items: plan?.afterSubmission },
      { label: 'Before the deadline', items: plan?.beforeDeadline }
    ].map((group) => (
      <div key={group.label}>
        <h4 className="font-medium pb-3 mb-3 border-b border-[var(--border-strong)]">{group.label}</h4>
        <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
          {group.items?.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      </div>
    ))}
  </div>
);
