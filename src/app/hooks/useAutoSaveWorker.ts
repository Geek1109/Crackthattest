import { useEffect, useRef } from 'react';
import { useCallback } from "react";

type AutoSavePayload = {
  code: string;
  selectedAnswers: Record<number, number>;
  timeLeft: number;
  currentQuestion: number;
};

type AutoSaveTrigger = "answer_change" | "question_navigation" | "idle_timeout" | "manual";

type AutoSaveRequestOptions = {
  trigger?: AutoSaveTrigger;
  force?: boolean;
};

const MIN_SAVE_GAP_MS = 1500;

export function useAutoSaveWorker(data: AutoSavePayload) {
  const workerRef = useRef<Worker | null>(null);
  const lastSnapshotRef = useRef<string | null>(null);
  const lastSentAtRef = useRef<number>(0);
  const latestPayloadRef = useRef<AutoSavePayload>(data);
  const { code, currentQuestion, selectedAnswers, timeLeft } = data;

  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/autoSaveWorker.js', import.meta.url));

    workerRef.current.onmessage = (event) => {
      const { status, result, error } = event.data;
      if (status === 'error') {
        console.error('Auto-save worker error:', error);
      } else {
        console.log('Auto-save successful:', result);
      }
    };

    workerRef.current.onerror = (e) => {
      console.error('Worker error:', e.message);
    };

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  useEffect(() => {
    latestPayloadRef.current = { code, selectedAnswers, timeLeft, currentQuestion };
  }, [code, currentQuestion, selectedAnswers, timeLeft]);

  const requestAutoSave = useCallback((options: AutoSaveRequestOptions = {}) => {
    if (!workerRef.current) return;

    const payload = latestPayloadRef.current;
    if (!payload.code) return;

    const now = Date.now();
    const snapshot = JSON.stringify({
      code: payload.code,
      currentQuestion: payload.currentQuestion,
      selectedAnswers: payload.selectedAnswers,
      // Bucket by 10s to avoid duplicate snapshots while still persisting time decay periodically.
      timeBucket: Math.floor(payload.timeLeft / 10),
    });

    const isDuplicate = snapshot === lastSnapshotRef.current;
    const isThrottled = now - lastSentAtRef.current < MIN_SAVE_GAP_MS;
    if (!options.force && (isDuplicate || isThrottled)) return;

    workerRef.current.postMessage({
      ...payload,
      trigger: options.trigger ?? "manual",
    });

    lastSnapshotRef.current = snapshot;
    lastSentAtRef.current = now;
  }, []);

  return { requestAutoSave };
}
