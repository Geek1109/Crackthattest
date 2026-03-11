"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDesktopOnly } from "../hooks/rules/useDesktopOnly";
import Link from "next/link";
import { buildApiUrl } from "@/lib/apiBase";
import { enabledRules } from "../hooks/rules/rules.config";
// import { enabledRules } from '../hooks/rules/rules.config';

interface TestDetails {
    uniqueCode: string;
    status: string;
    test: {
      id: number | null;
      title: string | null;
      timeLeft: number;
      has_negative_marking?: boolean;
      show_marks?: boolean;
    };
    student: {
      id: number | null;
      name: string | null;
      email: string | null;
    };
}


const AssignmentPageContent: React.FC = () => {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");

  const [details, setDetails] = useState<TestDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cameraMicGranted, setCameraMicGranted] = useState<boolean | null>(null);
  const [checkingPermissions, setCheckingPermissions] = useState(false);
  const [hasCheckedDevices, setHasCheckedDevices] = useState(false);
  const [deviceStatusText, setDeviceStatusText] = useState(
    "Please check camera and microphone access before starting the test.",
  );
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [capturingIdentity, setCapturingIdentity] = useState(false);
  const [identityCaptured, setIdentityCaptured] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);
  const [identityPreviewUrl, setIdentityPreviewUrl] = useState<string | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const requiresIdentityPhoto = enabledRules.proctoring || enabledRules.audioProctoring;

  useDesktopOnly()

  const stopPreviewStream = useCallback(() => {
    setPreviewStream((current) => {
      if (current) {
        current.getTracks().forEach((track) => track.stop());
      }
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      stopPreviewStream();
    };
  }, [stopPreviewStream]);

  useEffect(() => {
    if (!identityPreviewUrl) {
      return;
    }

    return () => {
      URL.revokeObjectURL(identityPreviewUrl);
    };
  }, [identityPreviewUrl]);

  useEffect(() => {
    const video = videoPreviewRef.current;
    if (!video) return;
    if (!previewStream) {
      video.srcObject = null;
      return;
    }

    video.srcObject = previewStream;
    video.play().catch(() => {});
  }, [previewStream]);

  useEffect(() => {
    if (!code) {
      setError("No test code provided.");
      setLoading(false);
      return;
    }

    const fetchDetails = async () => {
      try {
        const res = await fetch(buildApiUrl(`/api/tests/assignment/${encodeURIComponent(code)}/status`));
        const data = await res.json();

        if (!res.ok) {
          setError(data?.error || "Something went wrong.");
        } else if (data?.readyToTake !== true || !data?.test) {
           setError(data?.error || "Test cannot be attempted right now.");
        } 
        else {
          setDetails(data);
        }
      } catch (err) {
        console.error("Failed to fetch test details:", err);
        setError("Failed to fetch test details. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [code]);

  const requestCameraMic = async () => {
    setHasCheckedDevices(true);
    setIdentityError(null);
    setIdentityCaptured(false);
    if (identityPreviewUrl) {
      URL.revokeObjectURL(identityPreviewUrl);
      setIdentityPreviewUrl(null);
    }
    stopPreviewStream();

    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraMicGranted(false);
      setDeviceStatusText("Camera/microphone checks are not supported in this browser.");
      return;
    }

    setCheckingPermissions(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const hasVideoTrack = stream.getVideoTracks().length > 0;
      const hasAudioTrack = stream.getAudioTracks().length > 0;

      if (hasVideoTrack && hasAudioTrack) {
        setPreviewStream(stream);
        setCameraMicGranted(true);
        setDeviceStatusText(
          requiresIdentityPhoto
            ? "Camera and microphone access granted. Please capture your identity photo before starting."
            : "Camera and microphone access granted. You can start the test.",
        );
      } else {
        stream.getTracks().forEach((track) => track.stop());
        setCameraMicGranted(false);
        setDeviceStatusText("Could not verify both camera and microphone. Please retry.");
      }
    } catch (permissionError) {
      console.error("Camera/microphone permission failed:", permissionError);
      setCameraMicGranted(false);

      const mediaError = permissionError as DOMException | undefined;
      if (mediaError?.name === "NotAllowedError") {
        setDeviceStatusText("Camera/microphone permission denied. Please allow both and retry.");
      } else if (mediaError?.name === "NotFoundError") {
        setDeviceStatusText("Camera or microphone device not found. Please connect devices and retry.");
      } else if (mediaError?.name === "NotReadableError") {
        setDeviceStatusText("Camera or microphone is busy in another app/tab. Close it and retry.");
      } else {
        setDeviceStatusText("Unable to access camera/microphone right now. Please retry.");
      }
    } finally {
      setCheckingPermissions(false);
    }
  };

  const handleCaptureIdentityPhoto = async () => {
    if (!code) {
      setIdentityError("Test code is missing.");
      return;
    }
    const video = videoPreviewRef.current;
    if (!video || video.readyState < 2) {
      setIdentityError("Camera preview not ready. Please wait and try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 540;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setIdentityError("Unable to access capture context.");
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/jpeg", 0.92);
    });
    if (!blob) {
      setIdentityError("Unable to capture photo. Please retry.");
      return;
    }

    setCapturingIdentity(true);
    setIdentityError(null);
    try {
      const formData = new FormData();
      formData.append("code", code);
      formData.append("photo", blob, "identity.jpg");

      const response = await fetch(buildApiUrl("/api/proctoring/identity"), {
        method: "POST",
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setIdentityCaptured(false);
        setIdentityError(data?.error || data?.detail || "Failed to store identity photo.");
        return;
      }

      if (identityPreviewUrl) {
        URL.revokeObjectURL(identityPreviewUrl);
      }
      setIdentityPreviewUrl(URL.createObjectURL(blob));
      setIdentityCaptured(true);
      setDeviceStatusText("Identity photo captured. You can now start the test.");
    } catch (captureErr) {
      console.error("Identity capture failed:", captureErr);
      setIdentityCaptured(false);
      setIdentityError("Failed to upload identity photo. Please retry.");
    } finally {
      setCapturingIdentity(false);
    }
  };

  const formatHMS = (totalSeconds?: number) => {
    const s = Math.max(0, Number(totalSeconds ?? 0));
  
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
  
    const mm = String(m).padStart(2, "0");
    const ss = String(r).padStart(2, "0");
  
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${mm}:${ss} hours`;
    }
    return `${mm} minutes ${ss} seconds`;
  };
  

  const handleStartTest = () => {
    if (cameraMicGranted !== true) return;
    if (requiresIdentityPhoto && !identityCaptured) return;
    stopPreviewStream();

    // const width = window.screen.availWidth;
    // const height = window.screen.availHeight;
  
    window.open(
      "/quiz?code="+code, // Or whatever dynamic test URL
      "_blank",
      `width=${screen.availWidth},height=${screen.availHeight},left=0,top=0,` +
  `resizable=no,toolbar=no,menubar=no,location=no,status=no`
    );
 
    // Redirect to home page after opening test
  //  window.location.href = "/";
  };

  const canStartTest =
    hasCheckedDevices &&
    cameraMicGranted === true &&
    (!requiresIdentityPhoto || identityCaptured === true);

  if (loading) return <p className="text-muted-foreground">Loading test info...</p>;

  if (error) {
    return (
      <div className="p-4 bg-red-100 border border-red-300 text-red-700 rounded-md">
        <p>❌ {error}</p>
        <Link href="/" className="mt-4 inline-block underline text-blue-600 hover:text-blue-800">
          Go back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
        <main className="flex flex-col gap-6 items-center sm:items-start w-full text-lg row-start-2">
            <h2 className="text-2xl  max-w-xl font-semibold text-black text-center md:text-left  w-full">
           Welcome, {details?.student?.name || "Student"} 👋
            </h2>
            <p className="text-center max-w-xl sm:text-left w-full">
            You are about to begin the test: <strong>{details?.test?.title || "Untitled Test"}</strong>
            </p>
            <p className="text-center max-w-xl sm:text-left w-full">
            Test Duration: <strong>{formatHMS(details?.test?.timeLeft)}</strong>
            </p>

            <div className="mt-6 w-full">
            <h3 className="font-medium text-xl mb-2">🚨 Please Read Before You Start</h3>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
            <li>Do not switch tabs, navigate away, refresh, or close the browser during the test.</li>
            <li>Ensure a stable internet connection and begin the test only when you are fully prepared. The test cannot be paused or retaken once started.</li>
            <li>
              All questions are mandatory.{" "}
              {details?.test?.has_negative_marking
                ? "Negative marking is enabled (wrong answers reduce score)."
                : "There is no negative marking."}
            </li>
            <li>
              {details?.test?.show_marks === false
                ? "Marks are hidden after submission."
                : "Marks will be shown after submission."}
            </li>
            <li>The test will be automatically submitted and cannot be resumed if any suspicious activity is detected.</li>
            </ul>
            </div>

            <div className="w-full flex flex-col gap-3">
              <button
                type="button"
                onClick={requestCameraMic}
                disabled={checkingPermissions}
                className="rounded-full Small shadow border border-solid border-transparent transition-colors flex items-center justify-center bg-blue-600 text-white gap-2 hover:bg-blue-700 text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {checkingPermissions ? "Checking permissions..." : "Check Camera & Microphone"}
              </button>

              <p className="text-sm text-muted-foreground">
                {hasCheckedDevices || cameraMicGranted !== null
                  ? deviceStatusText
                  : "Please check camera and microphone access before starting the test."}
              </p>

              {cameraMicGranted === true && requiresIdentityPhoto && (
                <div className="w-full rounded-lg border border-gray-300 bg-gray-50 p-4 space-y-3">
                  <h4 className="font-semibold text-base">Identity Verification</h4>
                  <p className="text-sm text-gray-600">
                    Keep your face centered and click capture. This photo will be stored with your test code.
                  </p>
                  <video
                    ref={videoPreviewRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full max-w-xl rounded-md border border-gray-300 bg-black"
                  />
                  <button
                    type="button"
                    onClick={handleCaptureIdentityPhoto}
                    disabled={capturingIdentity}
                    className="rounded-full Small shadow border border-solid border-transparent transition-colors flex items-center justify-center bg-indigo-600 text-white gap-2 hover:bg-indigo-700 text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {capturingIdentity ? "Capturing..." : "Capture Identity Photo"}
                  </button>
                  {identityPreviewUrl && (
                    <div className="space-y-2">
                      <p className="text-sm text-green-700 font-medium">Identity photo captured successfully.</p>
                      <img
                        src={identityPreviewUrl}
                        alt="Captured identity"
                        className="w-48 rounded-md border border-gray-300"
                      />
                    </div>
                  )}
                  {identityError && <p className="text-sm text-red-600">{identityError}</p>}
                </div>
              )}

              <button
                type="button"
                onClick={handleStartTest}
                disabled={!canStartTest}
                className="rounded-full Small shadow border border-solid border-transparent transition-colors flex items-center justify-center bg-foreground text-background gap-2 hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Test
              </button>
            </div>
        </main>
    </div>

  );
};

const AssignmentPage = () => (
  <Suspense fallback={<p className="text-muted-foreground">Loading test info...</p>}>
    <AssignmentPageContent />
  </Suspense>
);

export default AssignmentPage;
