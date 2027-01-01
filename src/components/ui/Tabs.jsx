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
      className="flex items-center gap-6 overflow-x-auto [scrollbar-width:none]"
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
            className={`relative inline-flex items-center gap-1.5 min-h-14 text-sm whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-offset-[-3px] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[var(--tape)] after:origin-left after:transition-transform after:duration-500 after:ease-[var(--ease-out)] ${
              isActive
                ? 'text-[var(--text-primary)] font-medium after:scale-x-100'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] after:scale-x-0'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span className="text-xs tabular-nums text-[var(--text-muted)]">
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
