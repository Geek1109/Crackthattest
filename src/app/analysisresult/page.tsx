'use client';

import { useSearchParams } from "next/navigation";
import { getApiBaseUrl } from '@/lib/apiBase';
import { Suspense, useEffect, useState  } from 'react';
import { LayoutDashboard , User, LogOut } from "lucide-react";
import Link from "next/link";


interface Assignment {
   uniqueCode: string;
   submitted: boolean;
   attemptCount: number;
   score: number | null;
   outOf: number | null;
   createdAt: string;
   updatedAt: string;
   submittedAt: string;
 }
 
 interface Student {
   id: number;
   name: string;
   email: string;
 }
 
 interface Test {
   id: number;
   title: string;
   description: string;
   duration: number;
 }
 
 interface Status {
   success: boolean;
   message: string;
 }
 
 interface Option {
   id: number;
   text: string;
 }
 
 interface StudentAnswer {
   selectedOptionIds: number[];
 }
 
 interface CorrectAnswer {
   correctOptionIds: number[];
 }
 
 interface Question {
   id: number;
   text: string;
   options: Option[];
   studentAnswer: StudentAnswer;
   correctAnswer: CorrectAnswer;
 }
 
 interface ApiResponse {
   assignment: Assignment;
   student: Student;
   test: Test;
   status: Status;
   questions: Question[];
 }
function AnalysisResultContent() {

  
  const searchParams = useSearchParams();
  const code = searchParams.get("code")
 
   const [data, setData] = useState<ApiResponse | null>(null);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState<string | null>(null);
  
useEffect(() => {
  if (!code) {
    setError("Invalid test code");
    setLoading(false);
    return;
  }
     const fetchData = async () => {
       try {
          const apiBase = getApiBaseUrl();
         const res = await fetch(
           `${apiBase}/api/test/solution/${encodeURIComponent(code)}`,
           { cache: 'no-store' }
         );
 
         if (!res.ok) {
           throw new Error(`HTTP error: ${res.status}`);
         }
 
         const json: ApiResponse = await res.json();
         setData(json);
       } catch (err) {
         setError('Failed to load test data');
         console.error(err);
       } finally {
         setLoading(false);
       }
     };
 
     fetchData();
  }, [code]);

   if (loading) return <div className="p-6 text-center">Loading...</div>;
  if (error || !data)
    return <div className="p-6 text-center text-red-600">{error}</div>;


  const assignment = data.assignment;

  const hasVisibleMarks = typeof assignment.score === "number" && typeof assignment.outOf === "number" && assignment.outOf > 0;
  const percentage = hasVisibleMarks
    ? Math.round((assignment.score! / assignment.outOf!) * 100)
    : null;
  
  return (
    <><nav className="bg-gray-200 text-black px-6 py-4 flex justify-between items-center">
      {/* Logo / Brand */}
      <div className="flex items-center space-x-2">
        <LayoutDashboard  size={24} className=" hover:text-gray-500 " onClick={()=>window.location.href="/dashboard"}/>
        <span className="font-bold text-lg">{data?.student.name}</span>
      </div>

      
      {/* User & Logout */}
      <div className="flex items-center space-x-4">
        <Link href="/profile"><User size={24} /></Link>
        <LogOut
          size={24}
          className="cursor-pointer hover:text-red-400"
          onClick={() => {
            localStorage.removeItem("user");
            localStorage.removeItem("token");
            window.location.href = "/login";
          }}
        />
      </div>
    </nav>
    
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white shadow-xl rounded-2xl p-8 w-96 text-center">

        <h1 className="text-2xl font-bold mb-6">
          Test Result
        </h1>

        {/* Percentage Circle */}
        <div className="flex justify-center mb-6">
          <div className="w-32 h-32 rounded-full border-8 border-blue-500 flex items-center justify-center text-xl font-bold">
            {hasVisibleMarks ? `${percentage}%` : "Hidden"}
          </div>
        </div>

        <p className="text-lg mb-2">
          Score: <span className="font-semibold">
            {hasVisibleMarks ? `${assignment.score} / ${assignment.outOf}` : "Hidden"}
          </span>
        </p>

        <p className="text-sm text-gray-500 mb-2">
          Attempts: {assignment.attemptCount}
        </p>

        <p className="text-sm text-gray-500">
          Status: {assignment.submitted ? "Submitted " : "Not Submitted "}
        </p>

      </div>
    </div>
    </>
  );
}

export default function AnalysisResult() {
  return (
    <Suspense fallback={<div className="p-6 text-center">Loading...</div>}>
      <AnalysisResultContent />
    </Suspense>
  );
}
