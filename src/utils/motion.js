import { animate, stagger } from 'animejs';

/**
 * Shared motion design tokens for consistent pacing across the app.
 */
export const MOTION_TOKENS = {
  durationFast: 180,
  durationBase: 320,
  durationSlow: 460,
  easeOut: 'outCubic',
  easeInOut: 'inOutCubic',
  easeSpring: 'outBack(1.3)'
};

/**
 * Checks whether the user prefers reduced motion.
 */
export const prefersReducedMotion = () => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * Staggered entrance animation (transform + opacity only).
 * Returns the Anime.js animation instance or null when skipped.
 */
export const animateStaggeredEntrance = (targets, options = {}) => {
  if (!targets || prefersReducedMotion()) return null;

  const {
    delay = 0,
    staggerDelay = 45,
    duration = MOTION_TOKENS.durationBase,
    yOffset = 12,
    ease = MOTION_TOKENS.easeOut,
    onComplete
  } = options;

  return animate(targets, {
    opacity: [0, 1],
    translateY: [yOffset, 0],
    duration,
    delay: stagger(staggerDelay, { start: delay }),
    ease,
    onComplete
  });
};

/**
 * Subtle fade + slide transition for panels, modals, and tab views.
 */
export const animatePanelEntrance = (target, options = {}) => {
  if (!target || prefersReducedMotion()) return null;

  const {
    duration = MOTION_TOKENS.durationBase,
    yOffset = 8,
    scaleFrom = 0.99,
    ease = MOTION_TOKENS.easeOut
  } = options;

  return animate(target, {
    opacity: [0, 1],
    translateY: [yOffset, 0],
    scale: [scaleFrom, 1],
    duration,
    ease
  });
};

/**
 * Subtle hover lift and reset using Anime.js (transform only).
 */
export const animateHoverLift = (target, active) => {
  if (!target || prefersReducedMotion()) return null;
  return animate(target, {
    translateY: active ? -2 : 0,
    duration: MOTION_TOKENS.durationFast,
    ease: MOTION_TOKENS.easeOut
  });
};

/**
 * Numeric counter animation for latency, confidence, or corpus counts.
 */
export const animateNumericCounter = (onValueUpdate, startValue, endValue, options = {}) => {
  if (prefersReducedMotion()) {
    onValueUpdate(String(endValue));
    return null;
  }

  const {
    duration = 650,
    decimals = 0,
    ease = 'outQuad'
  } = options;

  const state = { val: Number(startValue) || 0 };

  return animate(state, {
    val: Number(endValue) || 0,
    duration,
    ease,
    onUpdate: () => {
      const formatted = decimals > 0
        ? state.val.toFixed(decimals)
        : Math.round(state.val).toString();
      onValueUpdate(formatted);
    }
  });
};

/**
 * Subtle micro-pulse for selection confirmation or completed trace steps.
 */
export const animatePulse = (target, options = {}) => {
  if (prefersReducedMotion() || !target) return null;

  return animate(target, {
    scale: [1, 1.02, 1],
    duration: 280,
    ease: 'outQuad',
    ...options
  });
};

/**
 * Scroll-triggered reveal synced with IntersectionObserver + Lenis viewport updates.
 * Elements start ready and reveal cleanly once as they enter the viewport.
 */
export const observeScrollReveal = (elements, options = {}) => {
  if (typeof window === 'undefined' || !elements) return () => {};
  const list = Array.from(elements).filter(Boolean);
  if (list.length === 0) return () => {};

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    list.forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
    return () => {};
  }

  const {
    threshold = 0.12,
    staggerDelay = 55,
    yOffset = 14,
    duration = MOTION_TOKENS.durationBase
  } = options;

  const revealed = new WeakSet();
  list.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = `translateY(${yOffset}px)`;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      const entering = entries
        .filter((entry) => entry.isIntersecting && !revealed.has(entry.target))
        .map((entry) => entry.target);

      if (entering.length > 0) {
        entering.forEach((el) => {
          revealed.add(el);
          observer.unobserve(el);
        });
        animate(entering, {
          opacity: [0, 1],
          translateY: [yOffset, 0],
          duration,
          delay: stagger(staggerDelay),
          ease: MOTION_TOKENS.easeOut
        });
      }
    },
    { threshold }
  );

  list.forEach((el) => observer.observe(el));

  return () => observer.disconnect();
};
