"use client";

import { useEffect } from "react";

export default function Result() {
    useEffect(() => {
      const timer = setTimeout(() => {
        window.close();
      }, 2000);

      return () => clearTimeout(timer);
    }, []);

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
      <main className="flex flex-col gap-8 row-start-2 items-center sm:items-start">
        <h1>HR will connect you with the feedback.</h1>
        <p>Thank you for taking the test!</p>
      </main>
    </div>
  );
}