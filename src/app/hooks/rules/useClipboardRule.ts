'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config'

type ViolationHandler = (message: string) => void;

export const useClipboardRule = (handleViolation: ViolationHandler) => {
  const enabled = enabledRules.clipboard;
  useEffect(() => {
    if (!enabled) return;
    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      handleViolation('Copying is not allowed');
    };

    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      handleViolation('Pasting is not allowed');
    };

    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);

    return () => {
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
    };
  }, [handleViolation, enabled]);
};
