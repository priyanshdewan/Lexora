import { useEffect } from 'react';

// Keep modal focus and wheel navigation inside the open surface.
export function useDialogFocus(isOpen, ref) {
  useEffect(() => {
    if (!isOpen || !ref.current) return undefined;
    const panel = ref.current;
    const previous = document.activeElement;
    // Hide background siblings from pointer and screen-reader navigation.
    const background = [];
    let branch = panel;
    while (branch.parentElement && branch !== document.body) {
      for (const sibling of branch.parentElement.children) {
        if (sibling !== branch) { background.push([sibling, sibling.inert]); sibling.inert = true; }
      }
      branch = branch.parentElement;
    }
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusables = () => [...panel.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')].filter(el => el.getClientRects().length);
    const focusFirst = () => (focusables()[0] || panel).focus();
    focusFirst();
    const trap = (event) => {
      if (event.key !== 'Tab') return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first) { event.preventDefault(); panel.focus(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    const contain = event => { if (!panel.contains(event.target)) focusFirst(); };
    panel.addEventListener('keydown', trap);
    document.addEventListener('focusin', contain);
    return () => {
      panel.removeEventListener('keydown', trap);
      document.removeEventListener('focusin', contain);
      background.forEach(([element, wasInert]) => { element.inert = wasInert; });
      document.body.style.overflow = oldOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [isOpen, ref]);
}
