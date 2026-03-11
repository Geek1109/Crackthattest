"use client";
import Editor from "@monaco-editor/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildApiUrl } from "@/lib/apiBase";

type Question = { id: number; title: string; description: string; example?: string };
type Language = { id: number; name: string; monaco: string };

// ---- Fallback questions (only used if props are empty) ----
const FALLBACK_QUESTIONS: Question[] = [
  {
    id: 1,
    title: "Sum of Two Numbers",
    description:
      "Write a function that returns the sum of two numbers. Name it `sum(a, b)`.",
    example: "Example:\nInput: a = 2, b = 3\nOutput: 5",
  },
  {
    id: 2,
    title: "Multiply Two Numbers",
    description:
      "Write a function `multiply(a, b)` that returns the product of two numbers.",
    example: "Example:\nInput: a = 4, b = 5\nOutput: 20",
  },
];

const STATIC_LANGS: Language[] = [
  { id: 63, name: "JavaScript (Node)", monaco: "javascript" },
  { id: 71, name: "Python 3",         monaco: "python" },
  { id: 62, name: "Java (OpenJDK)",   monaco: "java" },
  { id: 54, name: "C++ (GCC)",        monaco: "cpp" },
  { id: 51, name: "C# (Mono)",        monaco: "csharp" },
];

function judge0ToMonaco(name: string) {
  const s = name.toLowerCase();
  if (s.includes("python")) return "python";
  if (s.includes("javascript") || s.includes("node")) return "javascript";
  if (s.includes("c++")) return "cpp";
  if (s.includes("c#") || s.includes("csharp") || s.includes("c-sharp")) return "csharp";
  if (/\bjava\b/.test(s) && !s.includes("javascript")) return "java";
  return "plaintext";
}

function starterTemplate(monacoLang: string) {
  switch (monacoLang) {
    case "javascript": return `function sum(a, b){ return a + b; }\nconsole.log(sum(2,3));`;
    case "python":     return `def sum(a,b):\n    return a+b\nprint(sum(2,3))`;
    case "java":       return `import java.util.*;\nclass Main{ public static void main(String[] args){ System.out.print(2+3); } }`;
    case "cpp":        return `#include <bits/stdc++.h>\nusing namespace std; int main(){ cout<<2+3; }`;
    case "csharp":     return `using System; class Program{ static void Main(){ Console.Write(2+3); } }`;
    default:           return ``;
  }
}

function formatMMSS(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function useCountdown(initialSeconds: number, onExpire?: () => void) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (seconds <= 0) { onExpire?.(); return; }
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => setSeconds(s => s - 1), 1000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [seconds, onExpire]);

  return { seconds: Math.max(seconds, 0), isExpired: seconds <= 0 };
}

// 👇 component props type (no longer used as page props)
type CodeTestProps = {
  question?: Question;          // may be undefined initially
  questions?: Question[];       // optional list
  timeLeftSeconds?: number;     // remaining seconds; default 30 mins
};

// 👇 pure component, not exported as default
function CodeTest({
  question,
  questions = [],
  timeLeftSeconds = 1800,
}: CodeTestProps) {
  // -------- Source of truth list + navigation --------
  const list: Question[] =
    (questions && questions.length ? questions : FALLBACK_QUESTIONS);

  const [qIndex, setQIndex] = useState(0);
  // If server switches the single `question` prop later, prefer it
  const activeQuestion = question ?? list[qIndex] ?? null;
  const qid = activeQuestion?.id ?? 0;

  // If external props change (e.g., data arrives), reset index safely
  useEffect(() => {
    if (question) setQIndex(0);
  }, [question]);

  // -------- Languages (fetch from backend, safe fallback) --------
  const [langs, setLangs] = useState<Language[]>(STATIC_LANGS);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(buildApiUrl("/api/languages"), { cache: "no-store" });
        if (!res.ok) throw new Error("no /api/languages");
        const data: Array<{ id: number; name: string; monaco?: string }> = await res.json();

        // Use monaco from backend when present; otherwise derive it.
        const mapped = data.map(d => ({
          id: d.id,
          name: d.name,
          monaco: d.monaco ?? judge0ToMonaco(d.name),
        }))
        .filter(m => ["javascript", "python", "java", "cpp", "csharp"].includes(m.monaco));

        if (mapped.length) setLangs(mapped);
      } catch {
        // keep STATIC_LANGS
      }
    })();
  }, []);

  // -------- Persist language per-question only after qid exists --------
  const [languageId, setLanguageId] = useState<number>(STATIC_LANGS[0].id);
  const storageKey = useMemo(() => `lang-q-${qid}`, [qid]);

  useEffect(() => {
    if (typeof window === "undefined" || !qid) return;
    const saved = localStorage.getItem(storageKey);
    if (saved) setLanguageId(Number(saved));
  }, [qid, storageKey]);

  useEffect(() => {
    if (typeof window === "undefined" || !qid) return;
    localStorage.setItem(storageKey, String(languageId));
  }, [languageId, qid, storageKey]);

  const currentLang = langs.find(l => l.id === languageId) ?? STATIC_LANGS[0];

  // -------- Timer --------
  const { seconds, isExpired } = useCountdown(timeLeftSeconds);

  // -------- Editor & Run --------
  // Prevent losing user code: only set template if the current code equals the previous template or is empty.
  const [code, setCode] = useState(starterTemplate(currentLang.monaco));
  const lastTemplateKey = useRef<string>(`${qid}-${currentLang.monaco}`);
  const lastTemplateCode = useRef<string>(starterTemplate(currentLang.monaco));
  useEffect(() => {
    const newTemplate = starterTemplate(currentLang.monaco);
    const key = `${qid}-${currentLang.monaco}`;

    const userHasEdited =
      code.trim() !== "" && code !== lastTemplateCode.current;

    if (!userHasEdited || lastTemplateKey.current.split("-")[0] !== String(qid)) {
      setCode(newTemplate);
      lastTemplateCode.current = newTemplate;
      lastTemplateKey.current = key;
    } else {
      // keep user's code; just update refs
      lastTemplateKey.current = key;
      lastTemplateCode.current = newTemplate;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLang.monaco, qid]);

  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState("");
  const [execMs, setExecMs] = useState<number | null>(null);

  async function handleRun() {
    if (!qid) return;
    setRunning(true);
    setOutput("");
    const t0 = performance.now();
    try {
      const res = await fetch(buildApiUrl("/api/code/execute"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: qid, languageId, sourceCode: code }),
      });
      const data = await res.json().catch(() => ({} as unknown));

      // NOTE: keeping your original parsing logic as-is
      setOutput(
        typeof data === "string"
          ? JSON.parse(JSON.parse(data)?.stdout)
          : JSON.parse(JSON.stringify(data?.stdout, null, 2))
      );
    } catch (e: unknown) {
      setOutput(`Error: ${e}`);
    } finally {
      setExecMs(Math.round(performance.now() - t0));
      setRunning(false);
    }
  }

  // -------- States: loading / empty --------
  if (!activeQuestion) {
    return <div className="p-6 text-gray-300">No questions available.</div>;
  }

  const timeClass =
    seconds <= 60 ? "text-red-400"
    : seconds <= 5 * 60 ? "text-yellow-300"
    : "text-gray-200";

  // -------- UI --------
  return (
    <div className="grid grid-cols-12 gap-4 p-4">
      {/* Left: Question panel */}
      <aside className="col-span-4 bg-zinc-900 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-2">
          {list.map((q, idx) => (
            <button
              key={q?.id ?? idx}
              onClick={() => setQIndex(idx)}
              className={`w-6 h-6 rounded-full grid place-items-center text-xs transition
                ${idx === qIndex ? "bg-emerald-500 text-black" : "bg-zinc-700 text-gray-300 hover:bg-zinc-600"}`}
              aria-label={`Go to question ${idx + 1}`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <h2 className="text-xl font-semibold mb-2">{activeQuestion.title}</h2>
        <p className="text-gray-300 mb-4 whitespace-pre-wrap">
          {activeQuestion.description}
        </p>

        {activeQuestion.example && (
          <div className="bg-black/50 border border-green-700 rounded-xl p-4 text-green-400 font-mono">
            {activeQuestion.example}
          </div>
        )}
      </aside>

      {/* Right: Editor + controls */}
      <main className="col-span-8">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm">
            Language:&nbsp;
            <select
              value={languageId}
              disabled={isExpired}
              onChange={(e) => setLanguageId(Number(e.target.value))}
              className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1"
            >
              {langs.map(l => (<option key={l.id} value={l.id}>{l.name}</option>))}
            </select>
          </label>

          <div className={`text-sm font-semibold ${timeClass}`}>
            ⏱ {formatMMSS(seconds)} {isExpired ? "(time up)" : "remaining"}
          </div>
        </div>

        <div className="border border-zinc-700 rounded-xl overflow-hidden">
          <Editor
            height="46vh"
            language={currentLang.monaco}
            theme="vs-dark"
            value={code}
            onChange={(v) => setCode(v ?? "")}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              scrollBeyondLastLine: false,
              wordWrap: "on",
            }}
          />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={handleRun}
            disabled={running || isExpired || !qid}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50"
          >
            {running ? "Running..." : "Run Code"}
          </button>
          {execMs !== null && (
            <span className="text-xs text-gray-400">Last run: ~{execMs} ms</span>
          )}
        </div>

        <div className="mt-3">
          <div className="text-sm mb-1">Output:</div>
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 font-mono text-sm max-h-40 overflow-auto whitespace-pre-wrap">
            {output
              .replace(/\\r\\n/g, "\n")
              .replace(/\\n/g, "\n")
              .replace(/\\r/g, "\n")
              .replace(/\\t/g, "\t") || ""}
          </div>
        </div>

        <div className="mt-4 flex justify-between">
          <button
            onClick={() => setQIndex(i => Math.max(0, i - 1))}
            disabled={qIndex === 0}
            className="px-3 py-2 rounded bg-zinc-800 text-gray-400 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            onClick={() => setQIndex(i => Math.min(list.length - 1, i + 1))}
            disabled={qIndex >= list.length - 1}
            className="px-3 py-2 rounded bg-zinc-800 text-gray-200 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </main>
    </div>
  );
}

export default function Page() {
  // In future, you can read searchParams / fetch test by code, etc.
  // For now it just uses FALLBACK_QUESTIONS inside CodeTest.
  return <CodeTest />;
}
