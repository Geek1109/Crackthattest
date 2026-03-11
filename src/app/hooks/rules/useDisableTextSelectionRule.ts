'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config';


export const useDisableTextSelectionRule = () => {
  const enabled = enabledRules.disableTextSelection;

  useEffect(() => {
    if (!enabled) return;
    const style = document.createElement('style');
    style.innerHTML = `
      * {
        user-select: none !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, [enabled]);
};
