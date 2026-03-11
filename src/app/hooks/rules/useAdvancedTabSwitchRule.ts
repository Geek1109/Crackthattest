'use client';

import { useEffect } from 'react';

type ViolationHandler = (message: string) => void;

export const useAdvancedTabSwitchRule = (handleViolation: ViolationHandler) => {

  useEffect(() => {

    const onVisibilityChange = () => {
      if (document.hidden) {
        handleViolation('Tab switching detected');
      }
    };

    const onBlur = () => {
      setTimeout(() => {
        if (document.hidden) {
          handleViolation('User switched application (Alt+Tab)');
        }
      }, 100);
    };

    const onPageHide = () => {
      handleViolation('Page hidden or minimized');
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', onPageHide);
    };

  }, [handleViolation]);

};