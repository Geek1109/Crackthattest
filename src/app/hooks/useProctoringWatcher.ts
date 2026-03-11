"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { enabledRules } from "./rules/rules.config";
import { buildApiUrl } from "@/lib/apiBase";

const PROCTORING_API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PROCTORING_API_BASE?.trim()) ||
  buildApiUrl("/api/proctoring");
const TICK_MS = Number(process.env.NEXT_PUBLIC_PROCTORING_TICK_MS || process.env.PROCTORING_TICK_MS) || 1200;
const REQ_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_PROCTORING_REQ_TIMEOUT_MS || process.env.PROCTORING_REQ_TIMEOUT_MS) || 5000;
const FRAME_W = Number(process.env.NEXT_PUBLIC_PROCTORING_FRAME_W || process.env.PROCTORING_FRAME_W) || 640;
const JPEG_Q = Number(process.env.NEXT_PUBLIC_PROCTORING_JPEG_Q || process.env.PROCTORING_JPEG_Q) || 0.6;

export interface UseProctoringWatcherOptions {
  code: string;
  handleViolation: (reason: string) => void;
  enabled: boolean;
  required?: boolean;
}

export interface UseProctoringWatcherResult {
  active: boolean;
  degraded: boolean;
  permissionDenied: boolean | null;
  error: string | null;
}

export function useProctoringWatcher({
  code,
  handleViolation,
  enabled,
  required = false,
}: UseProctoringWatcherOptions): UseProctoringWatcherResult {
  const [active, setActive] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inFlightRef = useRef(false);
  const tickIdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const handleViolationRef = useRef(handleViolation);
  handleViolationRef.current = handleViolation;
  const lastViolationAtByCodeRef = useRef<Map<string, number>>(new Map());
  const proctoringCooldownMs =
    Number(enabledRules.proctoringViolationCooldownMs) > 0
      ? Number(enabledRules.proctoringViolationCooldownMs)
      : 4000;

  const emitViolation = useCallback((rawCode: string) => {
    const violationCode = String(rawCode || "PROCTORING_VIOLATION");
    const now = Date.now();
    const lastSeenAt = lastViolationAtByCodeRef.current.get(violationCode) || 0;
    if (now - lastSeenAt < proctoringCooldownMs) {
      return;
    }
    lastViolationAtByCodeRef.current.set(violationCode, now);

    const normalizedCode = violationCode.toUpperCase();
    const humanReadableMap: Record<string, string> = {
      LOOKING_SIDE: "Proctoring violation: Looking away from screen",
      LOOKING_UP: "Proctoring violation: Looking away from screen",
      LOOKING_DOWN: "Proctoring violation: Looking away from screen",
      MULTIPLE_FACES: "Proctoring violation: Multiple faces detected",
      NO_FACE_DARK: "Proctoring violation: Face not visible",
    };
    const message =
      humanReadableMap[normalizedCode] ||
      `Proctoring violation: ${normalizedCode.replaceAll("_", " ")}`;
    handleViolationRef.current(message);
  }, [proctoringCooldownMs]);

  const sendFrame = useCallback(async () => {
    if (!PROCTORING_API_BASE || !code || !streamRef.current || !videoRef.current || !canvasRef.current) return;
    if (inFlightRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx || video.readyState < 2) return;

    const w = Math.min(FRAME_W, video.videoWidth);
    const h = Math.round((video.videoHeight * w) / video.videoWidth);
    canvas.width = w;
    canvas.height = h;
    ctx.drawImage(video, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/jpeg", JPEG_Q);
    });
    if (!blob) return;

    inFlightRef.current = true;
    setDegraded(false);
    const controller = new AbortController();
    const to = setTimeout(() => controller.abort(), REQ_TIMEOUT_MS);
    try {
      const form = new FormData();
      form.append("frame", blob, "frame.jpg");
      form.append("code", code);
      const res = await fetch(`${PROCTORING_API_BASE.replace(/\/+$/, "")}/frame`, {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      clearTimeout(to);
      if (res.status === 429) {
        setDegraded(true);
        return;
      }
      if (!res.ok) {
        setDegraded(true);
        return;
      }
      const data = await res.json();
      const violations = data?.violations ?? [];
      for (const v of violations) {
        if (v?.code) emitViolation(v.code);
      }
    } catch (e) {
      clearTimeout(to);
      if ((e as Error).name === "AbortError") setDegraded(true);
      else setDegraded(true);
    } finally {
      inFlightRef.current = false;
    }
  }, [code, emitViolation, required]);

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
    const video = document.createElement("video");
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    const canvas = document.createElement("canvas");
    videoRef.current = video;
    canvasRef.current = canvas;

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        video.srcObject = stream;
        await video.play();
        setPermissionDenied(false);
        setError(null);

        const startRes = await fetch(`${PROCTORING_API_BASE.replace(/\/+$/, "")}/start`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        if (!startRes.ok && !cancelled) {
          setError("Proctoring start failed");
          return;
        }
        if (cancelled) return;
        setActive(true);

        const tick = () => {
          if (cancelled) return;
          sendFrame();
        };
        tickIdRef.current = setInterval(tick, TICK_MS);
      } catch (e) {
        if (!cancelled) {
          setPermissionDenied(true);
          setError((e as Error).message || "Permission denied");
          if (required) {
            emitViolation("PROCTORING_PERMISSION_DENIED");
          }
        }
      }
    })();

    return () => {
      cancelled = true;
      if (tickIdRef.current) {
        clearInterval(tickIdRef.current);
        tickIdRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      videoRef.current = null;
      canvasRef.current = null;
      setActive(false);
      setDegraded(false);
      if (code && PROCTORING_API_BASE) {
        fetch(`${PROCTORING_API_BASE.replace(/\/+$/, "")}/end`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        }).catch(() => {});
      }
    };
  }, [code, emitViolation, enabled, required, sendFrame]);

  return { active, degraded, permissionDenied, error };
}
