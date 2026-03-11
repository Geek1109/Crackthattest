'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config';

type ViolationHandler = (message: string) => void;

export const useDevToolsRule = (handleViolation: ViolationHandler) => {
  const enabled = enabledRules.devTools;

  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => {
      const devtoolsOpen =
        window.outerWidth - window.innerWidth > 160 ||
        window.outerHeight - window.innerHeight > 160;
      if (devtoolsOpen) {
        handleViolation('Developer tools opened');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [handleViolation, enabled]);
};
