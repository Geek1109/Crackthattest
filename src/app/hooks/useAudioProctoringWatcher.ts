"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { enabledRules } from "./rules/rules.config";
import { buildApiUrl } from "@/lib/apiBase";

const PROCTORING_API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PROCTORING_API_BASE?.trim()) ||
  buildApiUrl("/api/proctoring");
const AUDIO_TICK_MS = 1200;
const AUDIO_REQ_TIMEOUT_MS = 4000;

export interface UseAudioProctoringWatcherOptions {
  code: string;
  enabled: boolean;
  required?: boolean;
  handleViolation: (reason: string) => void;
}

export interface UseAudioProctoringWatcherResult {
  active: boolean;
  degraded: boolean;
  permissionDenied: boolean | null;
  error: string | null;
}

export function useAudioProctoringWatcher({
  code,
  enabled,
  required = false,
  handleViolation,
}: UseAudioProctoringWatcherOptions): UseAudioProctoringWatcherResult {
  const [active, setActive] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inFlightRef = useRef(false);
  const handleViolationRef = useRef(handleViolation);
  handleViolationRef.current = handleViolation;
  const lastViolationAtByCodeRef = useRef<Map<string, number>>(new Map());

  const proctoringCooldownMs =
    Number(enabledRules.proctoringViolationCooldownMs) > 0
      ? Number(enabledRules.proctoringViolationCooldownMs)
      : 4000;

  const emitViolation = useCallback(
    (rawCode: string) => {
      const violationCode = String(rawCode || "AUDIO_ANOMALY");
      const now = Date.now();
      const lastSeenAt = lastViolationAtByCodeRef.current.get(violationCode) || 0;
      if (now - lastSeenAt < proctoringCooldownMs) return;
      lastViolationAtByCodeRef.current.set(violationCode, now);

      const normalizedCode = violationCode.toUpperCase();
      const message =
        normalizedCode === "AUDIO_ANOMALY"
          ? "Proctoring violation: Unusual audio detected"
          : `Proctoring violation: ${normalizedCode.replaceAll("_", " ")}`;
      handleViolationRef.current(message);
    },
    [proctoringCooldownMs]
  );

  const sampleAudioMetrics = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return { rms: 0, peak: 0 };
    const data = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < data.length; i += 1) {
      const value = data[i];
      sumSq += value * value;
      const abs = Math.abs(value);
      if (abs > peak) peak = abs;
    }
    const rms = Math.sqrt(sumSq / data.length);
    return { rms, peak };
  }, []);

  const sendAudioMetrics = useCallback(async () => {
    if (!PROCTORING_API_BASE || !code || inFlightRef.current || !analyserRef.current) return;
    const audioContext = audioCtxRef.current;
    if (audioContext?.state === "suspended") {
      try {
        await audioContext.resume();
      } catch {
        return;
      }
    }

    const { rms, peak } = sampleAudioMetrics();
    inFlightRef.current = true;
    setDegraded(false);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), AUDIO_REQ_TIMEOUT_MS);
    try {
      const res = await fetch(`${PROCTORING_API_BASE.replace(/\/+$/, "")}/audio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          rms,
          peak,
          ts: Math.floor(Date.now() / 1000),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) {
        setDegraded(true);
        return;
      }
      const data = await res.json();
      const violations = data?.violations ?? [];
      for (const v of violations) {
        if (v?.code) emitViolation(v.code);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      setDegraded(true);
      void err;
    } finally {
      inFlightRef.current = false;
    }
  }, [code, emitViolation, required, sampleAudioMetrics]);

  useEffect(() => {
    if (!enabled || !code) {
      setActive(false);
      return;
    }
    if (!PROCTORING_API_BASE) {
      setActive(false);
      setError("Proctoring service URL is missing");
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;

        const audioCtx = new window.AudioContext();
        audioCtxRef.current = audioCtx;
        if (audioCtx.state === "suspended") {
          try {
            await audioCtx.resume();
          } catch {
            // Keep running; some browsers require an additional user gesture.
          }
        }
        const source = audioCtx.createMediaStreamSource(stream);
        sourceRef.current = source;
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.2;
        analyserRef.current = analyser;
        source.connect(analyser);

        setPermissionDenied(false);
        setError(null);
        setActive(true);

        timerRef.current = setInterval(() => {
          if (!cancelled) {
            void sendAudioMetrics();
          }
        }, AUDIO_TICK_MS);
      } catch (err) {
        if (!cancelled) {
          setPermissionDenied(true);
          setError((err as Error)?.message || "Audio permission denied");
          if (required) emitViolation("PROCTORING_AUDIO_PERMISSION_DENIED");
        }
      }
    })();

    return () => {
      cancelled = true;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (sourceRef.current) {
        sourceRef.current.disconnect();
        sourceRef.current = null;
      }
      if (analyserRef.current) {
        analyserRef.current.disconnect();
        analyserRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      setActive(false);
      setDegraded(false);
    };
  }, [code, emitViolation, enabled, required, sendAudioMetrics]);

  return { active, degraded, permissionDenied, error };
}
