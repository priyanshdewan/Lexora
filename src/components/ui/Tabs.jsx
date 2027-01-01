import React, { useRef } from 'react';

/**
 * Accessible horizontal tab strip with ArrowLeft/ArrowRight/Home/End keyboard navigation.
 */
export const Tabs = ({ tabs, activeTab, onChange, ariaLabel = 'View tabs' }) => {
  const listRef = useRef(null);

  const handleKeyDown = (e, currentIndex) => {
    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = tabs.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIndex];
      onChange(targetTab.id);
      const buttons = listRef.current?.querySelectorAll('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5"
    >
      {tabs.map((tab, idx) => {
        const Icon = tab.icon;
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-150 cursor-pointer border ${
              isActive
                ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-800 dark:border-blue-500 font-semibold shadow-xs'
                : 'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span
                className={`text-[11px] font-mono px-1.5 py-0.2 rounded-sm ${
                  isActive
                    ? 'bg-blue-800/70 dark:bg-blue-700/80 text-white'
                    : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
