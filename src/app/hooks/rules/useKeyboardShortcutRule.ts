'use client';
import { useEffect } from 'react';
import { enabledRules } from './rules.config';

type ViolationHandler = (message: string) => void;

export const useKeyboardShortcutRule = (handleViolation: ViolationHandler) => {
  const enabled = enabledRules.keyboardShortcuts;

  useEffect(() => {
    if (!enabled) return;
    const blockedKeys = new Set([
      'F12',
      'Control+Shift+I',
      'Control+Shift+J',
      'Control+C',
      'Control+X',
      'Control+V',
      'Control+U',
      'Control+S',
      'Control+P',
      'Control+Tab',
      'Control+Shift+Tab',
      'Control+PageUp',
      'Control+PageDown',
      // Best-effort screenshot shortcut detection (browser cannot guarantee all OS captures)
      'PrintScreen',
      'Meta+Shift+3',
      'Meta+Shift+4',
      'Meta+Shift+5',
      'Meta+Shift+S',
      'Meta+Alt+ArrowLeft',
      'Meta+Alt+ArrowRight',
      'Meta+[',
      'Meta+]',
      'Control+Shift+S',
    ]);

    const buildCombo = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      return `${e.metaKey ? 'Meta+' : ''}${e.ctrlKey ? 'Control+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${key}`;
    };

    const clearClipboardIfPossible = async () => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText('');
        }
      } catch {
        // Ignore clipboard permission failures.
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const keyCombo = buildCombo(e);
      const isPrintScreenLike = e.key === 'PrintScreen' || keyCombo.startsWith('Meta+Shift+3') || keyCombo.startsWith('Meta+Shift+4') || keyCombo.startsWith('Meta+Shift+5');

      if (blockedKeys.has(keyCombo)) {
        e.preventDefault();
        handleViolation(`Blocked shortcut: ${keyCombo}`);
        if (isPrintScreenLike) {
          void clearClipboardIfPossible();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        handleViolation('Screenshot attempt detected (PrintScreen)');
        void clearClipboardIfPossible();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleViolation, enabled]);
};
