'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config';

export const useFocusLossRule = (handleViolation: (reason: string) => void) => {
  const enabled = enabledRules.detectFocusLoss;

  useEffect(() => {
    if (!enabled) return;
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleViolation('Tab switch or window minimized');
      }
    };

    // const interval = setInterval(() => {
    //     if (!document.hasFocus()) {
    //         handleViolation('Detected loss of browser focus (polling fallback)');
    //     }
    //   }, 3000);

    const handleBlur = () => {
      // Ignore blur caused by browser permission prompts/dialogs where focus returns immediately.
      setTimeout(() => {
        if (document.visibilityState === 'hidden') {
          handleViolation('Browser lost focus (alt+tab, switched to another app)');
        }
      }, 120);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [handleViolation, enabled]);
};
