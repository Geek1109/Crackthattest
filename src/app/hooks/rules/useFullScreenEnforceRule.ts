'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config';

export const useFullScreenEnforceRule = (handleViolation: (reason: string) => void) => {
  const enabled = enabledRules.enforceFullScreen;

  useEffect(() => {
    if (!enabled) return;
    let hasEnteredFullScreen = false;

    const getFullScreenElement = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        mozFullScreenElement?: Element | null;
        msFullscreenElement?: Element | null;
      };
      return (
        doc.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement ||
        null
      );
    };

    const requestFullScreen = async () => {
      const elem = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
        mozRequestFullScreen?: () => Promise<void> | void;
        msRequestFullscreen?: () => Promise<void> | void;
      };

      if (getFullScreenElement()) {
        hasEnteredFullScreen = true;
        return;
      }

      try {
        if (elem.requestFullscreen) {
          await elem.requestFullscreen();
        } else if (elem.webkitRequestFullscreen) {
          await elem.webkitRequestFullscreen();
        } else if (elem.mozRequestFullScreen) {
          await elem.mozRequestFullScreen();
        } else if (elem.msRequestFullscreen) {
          await elem.msRequestFullscreen();
        }
      } catch {
        // Browsers can reject fullscreen if not triggered by gesture.
        // Do not count this as a violation; only detect actual exits.
      }
    };

    const enterFullScreen = async () => {
      await requestFullScreen();
    };

    const handleFullScreenChange = () => {
      const activeElement = getFullScreenElement();
      if (activeElement) {
        hasEnteredFullScreen = true;
        return;
      }
      if (hasEnteredFullScreen) {
        handleViolation('Exited full-screen mode');
      }
    };

    enterFullScreen();
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange as EventListener);
    document.addEventListener('mozfullscreenchange', handleFullScreenChange as EventListener);
    document.addEventListener('MSFullscreenChange', handleFullScreenChange as EventListener);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullScreenChange as EventListener);
      document.removeEventListener('mozfullscreenchange', handleFullScreenChange as EventListener);
      document.removeEventListener('MSFullscreenChange', handleFullScreenChange as EventListener);
    };
  }, [handleViolation, enabled]);
};
