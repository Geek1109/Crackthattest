'use client';
import { useEffect, useRef } from 'react';
import { enabledRules } from './rules.config';

export const useResizeViolationRule = (handleViolation: (reason: string) => void) => {
  const enabled = enabledRules.resizeAllowed === false;
  const baselineRef = useRef<{ w: number; h: number } | null>(null);
  const skipUntilRef = useRef<number>(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    // Use initial viewport as baseline. Screen metrics are not reliable because of browser chrome.
    baselineRef.current = {
      w: window.innerWidth,
      h: window.innerHeight,
    };
    skipUntilRef.current = Date.now() + 1500;

    const evaluateResize = () => {
      if (document.hidden) return;
      if (Date.now() < skipUntilRef.current) return;
      const baseline = baselineRef.current;
      if (!baseline) return;

      const widthDiff = Math.abs(window.innerWidth - baseline.w);
      const heightDiff = Math.abs(window.innerHeight - baseline.h);
      const widthThreshold = Math.max(80, Math.round(baseline.w * 0.08));
      const heightThreshold = Math.max(80, Math.round(baseline.h * 0.08));

      if (widthDiff > widthThreshold || heightDiff > heightThreshold) {
        handleViolation('Window size changed');
      }
    };

    const onResize = () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(evaluateResize, 150);
    };

    const onFullScreenChange = () => {
      // Keep baseline in sync when fullscreen mode changes to avoid false positives.
      baselineRef.current = {
        w: window.innerWidth,
        h: window.innerHeight,
      };
      skipUntilRef.current = Date.now() + 1000;
    };

    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFullScreenChange);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFullScreenChange);
    };
  }, [handleViolation, enabled]);
};
