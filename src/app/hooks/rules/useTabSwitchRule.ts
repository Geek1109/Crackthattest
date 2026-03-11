'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config';

type ViolationHandler = (message: string) => void;

export const useTabSwitchRule = (handleViolation: ViolationHandler) => {
  const enabled = enabledRules.tabSwitch;

  useEffect(() => {
    if (!enabled) return;
    const onVisibilityChange = () => {
      if (document.hidden) {
        handleViolation('Tab switch or window minimized');
      }
    };
    const onPageHide = () => {
      handleViolation('Tab switch or window minimized');
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [handleViolation, enabled]);
};
