import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { prefersReducedMotion } from '../../utils/motion.js';

const LenisContext = createContext(null);

/**
 * Root Lenis smooth-scroll provider.
 * - Cleans up its requestAnimationFrame loop and instance properly on unmount.
 * - Disables smooth wheel interpolation when prefers-reduced-motion is enabled.
 * - Exposes scroll subscription and scrollTo helpers so Anime.js animations stay synced.
 */
export const LenisProvider = ({ children }) => {
  const lenisRef = useRef(null);
  const rafIdRef = useRef(null);
  const subscribersRef = useRef(new Set());
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) {
      lenisRef.current = null;
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.15,
      prevent: (node) => node.hasAttribute?.('data-lenis-prevent'),
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.2,
      infinite: false
    });

    lenisRef.current = lenis;

    const handleLenisScroll = (event) => {
      subscribersRef.current.forEach((cb) => {
        try {
          cb(event);
        } catch (err) {
          console.warn('Lenis scroll subscriber error', err);
        }
      });
    };

    lenis.on('scroll', handleLenisScroll);

    const raf = (time) => {
      lenis.raf(time);
      rafIdRef.current = requestAnimationFrame(raf);
    };

    rafIdRef.current = requestAnimationFrame(raf);

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      lenis.off('scroll', handleLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const subscribeScroll = useCallback((callback) => {
    subscribersRef.current.add(callback);
    return () => {
      subscribersRef.current.delete(callback);
    };
  }, []);

  const scrollTo = useCallback((target, options = {}) => {
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(target, options);
      return;
    }
    if (typeof window !== 'undefined') {
      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: 'auto' });
      } else if (typeof target === 'string') {
        const el = document.querySelector(target);
        el?.scrollIntoView({ behavior: 'auto' });
      } else if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: 'auto' });
      }
    }
  }, [reducedMotion]);

  return (
    <LenisContext.Provider value={{ lenisRef, subscribeScroll, scrollTo, reducedMotion }}>
      {children}
    </LenisContext.Provider>
  );
};

/**
 * Subscribe to Lenis scroll frames (or native scroll fallback under reduced motion)
 * without causing React state re-renders.
 */
export const useLenisScroll = (callback) => {
  const ctx = useContext(LenisContext);

  useEffect(() => {
    if (!callback) return undefined;

    if (ctx && !ctx.reducedMotion) {
      return ctx.subscribeScroll(callback);
    }

    const handleNativeScroll = () => {
      const scroll = window.scrollY || 0;
      const limit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      callback({
        scroll,
        limit,
        velocity: 0,
        direction: 1,
        progress: Math.min(1, Math.max(0, scroll / limit))
      });
    };

    window.addEventListener('scroll', handleNativeScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleNativeScroll);
  }, [ctx, callback]);
};

export const useLenisControls = () => {
  const ctx = useContext(LenisContext);
  return {
    subscribeScroll: ctx?.subscribeScroll,
    scrollTo: ctx?.scrollTo || (() => {}),
    reducedMotion: ctx?.reducedMotion ?? false
  };
};
