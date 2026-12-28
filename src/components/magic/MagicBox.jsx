import React, { useRef, useCallback } from 'react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { animateHoverLift } from '../../utils/motion.js';

/**
 * Accessible interactive surface container with subtle CSS spotlight highlight
 * and Anime.js transform hover lift (respecting prefers-reduced-motion).
 */
export const MagicBox = ({
  children,
  className = '',
  enableSpotlight = true,
  enableBorderGlow = true,
  glowColor,
  spotlightRadius = 260,
  style = {},
  onClick,
  role,
  tabIndex,
  // Legacy props safely ignored to keep callers compatible
  enableStars: _enableStars,
  enableTilt: _enableTilt,
  enableMagnetism: _enableMagnetism,
  clickEffect: _clickEffect,
  particleCount: _particleCount,
  ...props
}) => {
  const { isDark } = useTheme();
  const boxRef = useRef(null);
  const effectiveGlowColor = glowColor || (isDark ? '59, 130, 246' : '29, 78, 216');
  const isInteractive = typeof onClick === 'function';

  const handleMouseMove = useCallback((e) => {
    const el = boxRef.current;
    if (!el || !enableSpotlight) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    el.style.setProperty('--spotlight-radius', `${spotlightRadius}px`);
  }, [enableSpotlight, spotlightRadius]);

  const handleMouseEnter = useCallback(() => {
    if (isInteractive && boxRef.current) {
      animateHoverLift(boxRef.current, true);
    }
  }, [isInteractive]);

  const handleMouseLeave = useCallback(() => {
    if (isInteractive && boxRef.current) {
      animateHoverLift(boxRef.current, false);
    }
  }, [isInteractive]);

  const handleKeyDown = (e) => {
    if (!isInteractive) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(e);
    }
  };

  return (
    <div
      ref={boxRef}
      onClick={onClick}
      onKeyDown={isInteractive ? handleKeyDown : undefined}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role={role ?? (isInteractive ? 'button' : undefined)}
      tabIndex={tabIndex ?? (isInteractive ? 0 : undefined)}
      className={`magic-box relative overflow-hidden transition-colors duration-200 group ${className}`}
      style={style}
      {...props}
    >
      {enableSpotlight && (
        <div
          aria-hidden="true"
          className="spotlight-overlay absolute inset-0 pointer-events-none transition-opacity duration-300 opacity-0 group-hover:opacity-100"
          style={{
            background: `radial-gradient(var(--spotlight-radius, 260px) circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(${effectiveGlowColor}, ${isDark ? '0.09' : '0.05'}), transparent 75%)`
          }}
        />
      )}

      {enableBorderGlow && (
        <div
          aria-hidden="true"
          className="border-glow absolute inset-0 pointer-events-none transition-opacity duration-300 opacity-0 group-hover:opacity-100 rounded-[inherit]"
          style={{
            padding: '1px',
            background: `radial-gradient(var(--spotlight-radius, 260px) circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(${effectiveGlowColor}, 0.55), transparent 55%)`,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude'
          }}
        />
      )}

      <div className="relative z-10 w-full h-full">
        {children}
      </div>
    </div>
  );
};
