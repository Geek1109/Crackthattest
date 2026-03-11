"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { buildApiUrl } from "@/lib/apiBase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Email is required.");
      return;
    }

    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!isValidEmail) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(buildApiUrl("/api/auth/student/forgot-password"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || "Unable to process your request right now.");
      } else {
        setMessage(
          data?.message ||
            "If your account exists, a password reset link has been sent to your email."
        );
      }
    } catch (requestError) {
      console.error("Forgot password request failed", requestError);
      setError("Unable to process your request right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto mt-16 border shadow-xl rounded-2xl p-8">
      <h1 className="text-center text-2xl mb-2">Forgot Password</h1>
      <p className="text-center text-sm text-gray-500 mb-6">
        Enter your account email to receive a reset link.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          className="w-full pl-3 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-500"
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 border border-gray-200 rounded-lg text-white bg-gray-900 hover:bg-[#435663] disabled:opacity-60"
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </button>
      </form>

      {error ? <p className="text-center text-red-600 mt-4">{error}</p> : null}
      {message ? <p className="text-center text-green-700 mt-4">{message}</p> : null}

      <div className="text-center mt-6">
        <Link href="/login" className="text-blue-600 hover:underline">
          Back to login
        </Link>
      </div>
    </main>
  );
}

