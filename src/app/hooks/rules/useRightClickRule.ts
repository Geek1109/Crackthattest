'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config';

type ViolationHandler = (message: string) => void;

export const useRightClickRule = (handleViolation: ViolationHandler) => {
  const enabled = enabledRules.rightClick;

  useEffect(() => {
    if (!enabled) return;
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      handleViolation('Right-click is disabled');
    };

    document.addEventListener('contextmenu', onContextMenu);
    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, [handleViolation, enabled]);
};
