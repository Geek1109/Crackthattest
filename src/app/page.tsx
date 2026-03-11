"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { buildApiUrl } from "@/lib/apiBase";

const HomeContent: React.FC = () => {
  const [testCode, setTestCode] = useState("")
  const [loading, setLoading] = useState(false);
  const [statusError, setStatusError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeError = searchParams.get("error") || "";

  const handleStart = async () => {
    // window.location.href = "/solved-test"
    if (!testCode.length || loading) return;
    setStatusError("");

    if (testCode === "ABCCODING") {
      router.push("/coding-test");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(buildApiUrl(`/api/tests/assignment/${encodeURIComponent(testCode)}/status`));
      const data = await response.json();

      if (!response.ok) {
        setStatusError(data?.error || "Unable to verify test code.");
        return;
      }

      if (data?.readyToTake !== true) {
        setStatusError(data?.error || "This test cannot be attempted right now.");
        return;
      }

      router.push(`/assignment?code=${encodeURIComponent(testCode)}`);
    } catch (err) {
      console.error("Failed to validate test code:", err);
      setStatusError("Unable to verify test code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
       <div className="w-full flex justify-end gap-3">
      <Link className="rounded-full inline-flex border border-solid Small shadow transition-colors items-center justify-center bg-foreground text-background gap-2 hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5"  href="/registration">Register</Link>
       <Link className="rounded-full inline-flex border border-solid Small shadow transition-colors items-center justify-center bg-foreground text-background gap-2 hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5" href="/login">Login</Link>
      </div>
      <main className="flex flex-col gap-8 row-start-2 items-center sm:items-start">
        <h1 className="text-6xl"><span className="text-xl">Crack that </span>TEST</h1>
        <p>{codeError}</p>
        {statusError ? <p className="text-red-600">{statusError}</p> : null}
        <label>Please enter your unique test code</label>
        <input className="w-full p-2 text-black" type="text" name="code" onChange={(e) => setTestCode(e.target.value)} />
        <div className="flex gap-4 items-center flex-col sm:flex-row">
          <button
            className="rounded-full border border-solid Small shadow  transition-colors flex items-center justify-center bg-foreground text-background gap-2 hover:bg-[#383838] dark:hover:bg-[#ccc] text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5"
            onClick={handleStart}
            disabled={!testCode.length || loading}
          >
            <svg className="w-6 h-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
              <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5.365V3m0 2.365a5.338 5.338 0 0 1 5.133 5.368v1.8c0 2.386 1.867 2.982 1.867 4.175 0 .593 0 1.292-.538 1.292H5.538C5 18 5 17.301 5 16.708c0-1.193 1.867-1.789 1.867-4.175v-1.8A5.338 5.338 0 0 1 12 5.365ZM8.733 18c.094.852.306 1.54.944 2.112a3.48 3.48 0 0 0 4.646 0c.638-.572 1.236-1.26 1.33-2.112h-6.92Z"/>
            </svg>


            {loading ? "Checking..." : "Start Test"}
          </button>
          <Link
            className="rounded-full border border-solid Small shadow transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#ccc] hover:border-transparent text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5 sm:min-w-44"
            href="/how-this-test-works"
            target="_blank"
            rel="noopener noreferrer"
          >
            How it works?
          </Link>
        </div>
      </main>
      
    </div>
    <footer style={{height:30,width:"100%",boxShadow:'0px -1px 0px grey'}}><p style={{color:'grey',textAlign:'center'}}>© 2025 Crack that Test. All rights reserved </p>
     </footer>
   </> 
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <HomeContent />
    </Suspense>
  );
}
