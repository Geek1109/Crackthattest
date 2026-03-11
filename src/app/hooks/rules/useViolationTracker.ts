n'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { enabledRules } from './rules.config';

export const useViolationTracker = (
  maxViolations: number,
  onLimitReached: () => void
) => {
  const [count, setCount] = useState(0);
  const countRef = useRef(0);
  const limitReachedRef = useRef(false);
  const onLimitReachedRef = useRef(onLimitReached);
  const lastSeenReasonAtRef = useRef<Map<string, number>>(new Map());
  const dedupeMs =
    Number(enabledRules.violationDedupeMs) > 0
      ? Number(enabledRules.violationDedupeMs)
      : 1500;

  useEffect(() => {
    onLimitReachedRef.current = onLimitReached;
  }, [onLimitReached]);

  const handleViolation = useCallback((reason: string) => {
    const normalizedReason =
      typeof reason === 'string' && reason.trim()
        ? reason.trim()
        : 'Violation detected';
    const now = Date.now();
    const lastSeenAt = lastSeenReasonAtRef.current.get(normalizedReason) || 0;
    if (now - lastSeenAt < dedupeMs) {
      return;
    }
    lastSeenReasonAtRef.current.set(normalizedReason, now);

    const newCount = countRef.current + 1;
    countRef.current = newCount;
    setCount(newCount);
    if (newCount < maxViolations) {
      alert(`⚠️ Violation Detected: ${normalizedReason} (${newCount}/${maxViolations})`);
    }

    if (newCount >= maxViolations && !limitReachedRef.current) {
      limitReachedRef.current = true;
      onLimitReachedRef.current();
    }
  }, [dedupeMs, maxViolations]);

  return { count, handleViolation };
};
