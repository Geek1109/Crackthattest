'use client';

import { useEffect } from 'react';

type ViolationHandler = (message: string) => void;

export const useScreenshotPreventionRule = (handleViolation: ViolationHandler) => {
  useEffect(() => {

    const detectScreenshot = (e: KeyboardEvent) => {

      const key = e.key.toLowerCase();

      const isPrintScreen = key === 'printscreen';
      const isWindowsSnip = e.shiftKey && e.metaKey && key === 's';
      const isAltPrint = e.altKey && key === 'printscreen';

      if (isPrintScreen || isWindowsSnip || isAltPrint) {
        e.preventDefault();
        handleViolation('Screenshot attempt detected');
      }

    };

    window.addEventListener('keydown', detectScreenshot);

    return () => {
      window.removeEventListener('keydown', detectScreenshot);
    };

  }, [handleViolation]);
};