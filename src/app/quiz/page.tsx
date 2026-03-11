"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAutoSaveWorker } from '../hooks/useAutoSaveWorker';
import { useViolationTracker } from '../hooks/rules/useViolationTracker';
import { useTabSwitchRule } from '../hooks/rules/useTabSwitchRule';
import { useRightClickRule } from '../hooks/rules/useRightClickRule';
import { useScreenshotPreventionRule } from "../hooks/rules/useScreenshotPrevention";
import { useAdvancedTabSwitchRule } from "../hooks/rules/useAdvancedTabSwitchRule";
import { useDevToolsRule } from '../hooks/rules/useDevToolsRule';
import { useClipboardRule } from '../hooks/rules/useClipboardRule';
import { useKeyboardShortcutRule } from '../hooks/rules/useKeyboardShortcutRule';
import { useDisableTextSelectionRule } from '../hooks/rules/useDisableTextSelectionRule';
// import { enabledRules } from '../hooks/rules/rules.config';
import {useFullScreenEnforceRule } from '../hooks/rules/useFullScreenEnforceRule'
import { useResizeViolationRule } from "../hooks/rules/useResizeViolationRule";
import { useDesktopOnly } from "../hooks/rules/useDesktopOnly";
import { useProctoringWatcher } from "../hooks/useProctoringWatcher";
import { useAudioProctoringWatcher } from "../hooks/useAudioProctoringWatcher";
import { useFocusLossRule } from "../hooks/rules/useFocusLossRule";
import { enabledRules } from "../hooks/rules/rules.config";
import { buildApiUrl } from "@/lib/apiBase";
import MarkdownContent from "../components/MarkdownContent";

// interface Test{
//   testId: number,
//   title: string,
//   userName: string,
//   userEmail: string,
//   questions:Question[],
//   timeLeft:number,
//   answers: string | null,
//   currentQuestion: number | null
// }
interface Question {
  id: number;
  text: string;
  options: Options[];
}

interface Options{
  id: number,
  text: string
}

const QuizContent: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: number }>({});
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [cameraMicGranted, setCameraMicGranted] = useState<boolean | null>(null);
  const [checkingDeviceAccess, setCheckingDeviceAccess] = useState<boolean>(true);
  const [userName, setUserName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const selectedAnswersRef = useRef<Record<number, number>>({});
  const idleTimerRef = useRef<number | null>(null);
  const isSubmittingRef = useRef<boolean>(false);

  const handleSubmit = useCallback(async (type="default") => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    if(type == "timeout"){
      setTimeLeft(0);
    }
  
    try {
      const res = await fetch(buildApiUrl('/api/tests/submit'), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          answers: selectedAnswersRef.current,
          timeLeft: type == "timeout" ? 0 : timeLeft,
          submittedAt: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error("Submission failed");
      await res.json();
  
      router.push(`/result?code=${code}`);
    } catch (error) {
      isSubmittingRef.current = false;
      console.error(error);
      alert("Something went wrong while submitting the test. Please try again.");
    }
  }, [code, router, timeLeft]);

  // const { count, handleViolation } = useViolationTracker(5, () => {
  //   handleSubmit("timeout");
  // });
 
  const { handleViolation } = useViolationTracker(enabledRules.maxViolations, () => {
    handleSubmit("timeout");
  });

  const guardedHandleViolation = useCallback((reason: string) => {
    if (isSubmittingRef.current) {
      return;
    }
    handleViolation(reason);
  }, [handleViolation]);

  const { active: proctoringActive, degraded: proctoringDegraded } = useProctoringWatcher({
    code: code ?? "",
    handleViolation: guardedHandleViolation,
    enabled: enabledRules.proctoring && cameraMicGranted === true && (questions?.length ?? 0) > 0,
    required: enabledRules.proctoring,
  });
  const { active: audioProctoringActive, degraded: audioProctoringDegraded } = useAudioProctoringWatcher({
    code: code ?? "",
    handleViolation: guardedHandleViolation,
    enabled: enabledRules.audioProctoring && cameraMicGranted === true && (questions?.length ?? 0) > 0,
    required: enabledRules.audioProctoring,
  });

  // We need to rework and change the hooks to accept flags in props.
  useTabSwitchRule(guardedHandleViolation);
  useRightClickRule(guardedHandleViolation);
  useDevToolsRule(guardedHandleViolation);
  useClipboardRule(guardedHandleViolation);
  useKeyboardShortcutRule(guardedHandleViolation);
  useDisableTextSelectionRule();
  useFullScreenEnforceRule(guardedHandleViolation);
  useFocusLossRule(guardedHandleViolation);
  useDesktopOnly()
  useScreenshotPreventionRule(guardedHandleViolation);
  useAdvancedTabSwitchRule(guardedHandleViolation);

  // if (enabledRules.tabSwitch) useTabSwitchRule(handleViolation);
  // if (enabledRules.rightClick) useRightClickRule(handleViolation);
  // if (enabledRules.devTools) useDevToolsRule(handleViolation);
  // if (enabledRules.clipboard) useClipboardRule(handleViolation);
  // if (enabledRules.keyboardShortcuts) useKeyboardShortcutRule(handleViolation);
  // if (enabledRules.disableTextSelection) useDisableTextSelectionRule();
  // if (enabledRules.enforceFullScreen) useFullScreenEnforceRule(handleViolation);
  // if (enabledRules.enforceDesktopOnly) useDesktopOnly()
  useResizeViolationRule(guardedHandleViolation);

  const { requestAutoSave } = useAutoSaveWorker({
    code: code ?? "",
    selectedAnswers,
    timeLeft,
    currentQuestion
  });

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current != null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const resetIdleTimer = useCallback(() => {
    clearIdleTimer();
    if (cameraMicGranted !== true || questions.length === 0) return;
    idleTimerRef.current = window.setTimeout(() => {
      requestAutoSave({ trigger: "idle_timeout" });
    }, 10000);
  }, [cameraMicGranted, clearIdleTimer, questions.length, requestAutoSave]);

  useEffect(() => {
    selectedAnswersRef.current = selectedAnswers;
  }, [selectedAnswers]);

  useEffect(() => {
    if (!isSubmittingRef.current && cameraMicGranted === true && timeLeft === 0 && questions.length > 0) {
      handleSubmit("timeout");
    }
  }, [cameraMicGranted, handleSubmit, questions.length, timeLeft]);

  useEffect(() => {
    if (!code) {
      router.push("/?error=Invalid quiz code");
      return;
    }

    const fetchQuestions = async () => {
      try {
        const res = await fetch(buildApiUrl(`/api/tests/${code}`));
        if (!res.ok) {
          console.log(res)
          const data = await res.json();
          const serverError = data?.error || "Failed to load quiz";
        console.log(data?.error)
          router.push(`/?error=${encodeURIComponent(serverError)}`);
          return;
        }
        const data = await res.json()
        // Expecting API to return: { questions: [ { id, text, options: [], correct: [] } ] }
        setQuestions(data.questions);
        setTimeLeft(data.timeLeft); // 60s per question
        setSelectedAnswers(data.answers ?? {})
        setCurrentQuestion(data.currentQuestion ?? 0)
        setUserName(data.userName ?? null);
        setUserEmail(data.userEmail ?? null);
      } catch (err) {
        console.error("Failed to fetch quiz questions", err);
        router.push("/?error=Invalid quiz code or failed to load");
      } finally {
        setLoading(false);
      }
    };
    fetchQuestions();
  }, [code, router]);

  useEffect(() => {
    if (questions.length === 0 || cameraMicGranted !== true) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [questions, cameraMicGranted]);

  useEffect(() => {
    if (cameraMicGranted !== true || questions.length === 0) return;
    requestAutoSave({ trigger: "answer_change" });
  }, [requestAutoSave, selectedAnswers, cameraMicGranted, questions.length]);

  useEffect(() => {
    if (cameraMicGranted !== true || questions.length === 0) return;
    requestAutoSave({ trigger: "question_navigation" });
  }, [requestAutoSave, currentQuestion, cameraMicGranted, questions.length]);

  useEffect(() => {
    if (cameraMicGranted !== true || questions.length === 0) return;
    const onActivity = () => resetIdleTimer();
    window.addEventListener("click", onActivity, { passive: true });
    window.addEventListener("mousemove", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity);
    resetIdleTimer();

    return () => {
      window.removeEventListener("click", onActivity);
      window.removeEventListener("mousemove", onActivity);
      window.removeEventListener("keydown", onActivity);
      clearIdleTimer();
    };
  }, [cameraMicGranted, questions.length, resetIdleTimer, clearIdleTimer]);

  const handleSelectAnswer = (question: number, answer: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [question]: answer }));
    resetIdleTimer();
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) setCurrentQuestion(currentQuestion + 1);
    resetIdleTimer();
  };

  const handlePrev = () => {
    if (currentQuestion > 0) setCurrentQuestion(currentQuestion - 1);
    resetIdleTimer();
  };

  const handleQuestionJump = (index: number) => {
    setCurrentQuestion(index);
    resetIdleTimer();
  };

  const requestCameraMic = useCallback(async () => {
    setCheckingDeviceAccess(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setCameraMicGranted(true);
    } catch {
      setCameraMicGranted(false);
    } finally {
      setCheckingDeviceAccess(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const checkExistingPermissions = async () => {
      try {
        const navWithPermissions = navigator as Navigator & {
          permissions?: { query: (descriptor: PermissionDescriptor) => Promise<PermissionStatus> };
        };

        if (!navWithPermissions.permissions?.query) {
          if (isMounted) {
            setCameraMicGranted(null);
            setCheckingDeviceAccess(false);
          }
          return;
        }

        const [cameraPermission, microphonePermission] = await Promise.all([
          navWithPermissions.permissions.query({ name: "camera" as PermissionName }),
          navWithPermissions.permissions.query({ name: "microphone" as PermissionName }),
        ]);

        if (!isMounted) return;
        if (cameraPermission.state === "granted" && microphonePermission.state === "granted") {
          setCameraMicGranted(true);
        } else if (cameraPermission.state === "denied" || microphonePermission.state === "denied") {
          setCameraMicGranted(false);
        } else {
          setCameraMicGranted(null);
        }
      } catch (permissionError) {
        console.error("Permission check failed:", permissionError);
        if (isMounted) setCameraMicGranted(null);
      } finally {
        if (isMounted) setCheckingDeviceAccess(false);
      }
    };

    checkExistingPermissions();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) return <div className="text-center mt-10">Loading quiz...</div>;
  if (!questions.length) return <div className="text-center mt-10 text-red-500">No questions found!</div>;

  if (checkingDeviceAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-black p-6">
        <div className="w-full max-w-md bg-white p-6 rounded-lg shadow-lg text-center">
          <h2 className="text-xl font-bold mb-4">Checking camera &amp; microphone access...</h2>
        </div>
      </div>
    );
  }

  if (cameraMicGranted === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-black p-6">
        <div className="w-full max-w-md bg-white p-6 rounded-lg shadow-lg text-center">
          <h2 className="text-xl font-bold mb-4">Camera &amp; microphone required</h2>
          <p className="text-gray-600 mb-6">To start the test, please allow camera and microphone access.</p>
          <button
            type="button"
            onClick={requestCameraMic}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
          >
            Allow camera and microphone
          </button>
        </div>
      </div>
    );
  }

  if (cameraMicGranted === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-black p-6">
        <div className="w-full max-w-md bg-white p-6 rounded-lg shadow-lg text-center">
          <h2 className="text-xl font-bold mb-4 text-red-600">Permission denied</h2>
          <p className="text-gray-600 mb-6">You cannot start the test without camera and microphone access.</p>
          <button
            type="button"
            onClick={requestCameraMic}
            className="px-6 py-3 bg-gray-600 text-white rounded-lg font-medium hover:bg-gray-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-black p-6">
      <div className="fixed inset-0 pointer-events-none z-[1] opacity-[0.07] select-none">
        <div className="absolute top-8 left-8 rotate-[-18deg] text-sm font-semibold">
          {userEmail || userName || code}
        </div>
        <div className="absolute top-20 right-12 rotate-[14deg] text-sm font-semibold">
          {userEmail || userName || code}
        </div>
        <div className="absolute bottom-12 left-14 rotate-[18deg] text-sm font-semibold">
          {userEmail || userName || code}
        </div>
        <div className="absolute bottom-20 right-8 rotate-[-12deg] text-sm font-semibold">
          {userEmail || userName || code}
        </div>
      </div>
      {proctoringDegraded && (
        <div className="fixed top-0 left-0 right-0 bg-amber-500 text-black text-center py-1 text-sm z-10">
          Proctoring temporarily degraded — still running
        </div>
      )}
      {audioProctoringDegraded && (
        <div className="fixed top-6 left-0 right-0 bg-amber-500 text-black text-center py-1 text-sm z-10">
          Audio proctoring temporarily degraded — still running
        </div>
      )}
      {proctoringActive && (
        <div className="fixed top-0 right-0 mt-2 mr-2 text-xs text-gray-600 bg-white/90 px-2 py-1 rounded z-10">
          Proctoring active
        </div>
      )}
      {audioProctoringActive && (
        <div className="fixed top-7 right-0 mt-2 mr-2 text-xs text-gray-600 bg-white/90 px-2 py-1 rounded z-10">
          Audio proctoring active
        </div>
      )}
      <div className="w-full bg-white p-6 rounded-lg shadow-lg relative z-[2]">
        <h2 className="text-3xl font-bold text-center mb-4">Quiz</h2>
        <div className="text-red-500 font-semibold text-center mb-4">Time Left: {Math.floor(timeLeft / 60)+ ":" + (timeLeft % 60).toString().padStart(2, '0')}</div>

        <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 lg:grid-cols-15 gap-2 justify-center py-2 mb-4 max-w-[1200px] mx-auto">
          {questions.map((q, index) => (
            <button
              key={q.id}
              className={`px-3 py-1 rounded-full text-white ${currentQuestion === index ? "bg-blue-600" : "bg-gray-400"}`}
              onClick={() => handleQuestionJump(index)}
            >
              {index+1}
            </button>
          ))}
        </div>

        <div className="flex-1 items-center w-full bg-white m-4 p-4 rounded-lg shadow-lg border-b border-gray-700">
          <MarkdownContent
            content={questions[currentQuestion]?.text || ""}
            className="[&_code]:font-mono [&_code]:text-lg [&_code]:font-bold  "
          />
          <div className="space-y-4">
  {questions[currentQuestion]?.options.map((option) => (
    <label
      key={option.id}
      className="flex items-start gap-3 p-4 border rounded-lg mb-2 cursor-pointer w-full shadow-sm hover:bg-gray-200"
    >
      <input
        type="radio"
        className="mt-2 focus:ring-0 focus:ring-offset-0 focus:outline-none "
        checked={
          selectedAnswers[questions[currentQuestion].id] === option.id
        }
        onChange={() =>
          handleSelectAnswer(
            questions[currentQuestion].id,
            option.id
          )
        }
      />

      <MarkdownContent
        content={option.text}
        className="flex-1 [&_code]:font-mono [&_code]:text-base"
      />
    </label>
  ))}
</div>
        </div>

        <div className="flex justify-between mt-6">
          <button className="px-4 py-2 bg-gray-500 text-white rounded-lg disabled:opacity-50" onClick={handlePrev} disabled={currentQuestion === 0}>
            Prev
          </button>
          <button className="px-4 py-2 bg-green-500 text-white rounded-lg disabled:opacity-50" onClick={() => handleSubmit()} disabled={isSubmittingRef.current}>
            Submit
          </button>
          <button className="px-4 py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50" onClick={handleNext} disabled={currentQuestion === questions.length - 1}>
            Next
          </button>
          
        </div>
      </div>
    </div>
  );
};

const Quiz = () => (
  <Suspense fallback={<div className="text-center mt-10">Loading quiz...</div>}>
    <QuizContent />
  </Suspense>
);

export default Quiz;
