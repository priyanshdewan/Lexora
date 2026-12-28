import React from 'react';
import { Button } from '../ui/Button.jsx';

/**
 * MagicButton preserves backwards-compatible prop names while delegating to the
 * accessible, tokenized Button primitive (no GSAP or DOM ripple allocations).
 */
export const MagicButton = ({
  children,
  onClick,
  className = '',
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  type = 'button',
  icon: Icon,
  // Legacy animation props accepted safely without cluttering DOM
  glowColor: _glowColor,
  enableMagnetism: _enableMagnetism,
  enableTilt: _enableTilt,
  clickEffect: _clickEffect,
  ...props
}) => {
  return (
    <Button
      variant={variant}
      size={size}
      disabled={disabled}
      loading={loading}
      type={type}
      icon={Icon}
      onClick={onClick}
      className={className}
      {...props}
    >
      {children}
    </Button>
  );
};
