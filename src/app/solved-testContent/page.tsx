'use client';

import { Suspense, useEffect, useState  } from 'react';
import { useSearchParams } from 'next/navigation';
import { getApiBaseUrl } from '@/lib/apiBase';
import Link from 'next/link';
import MarkdownContent from '../components/MarkdownContent';

interface Assignment {
  uniqueCode: string;
  submitted: boolean;
  attemptCount: number;
  score: number;
  outOf: number;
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



function SolvedTestPageContent() {
 const searchParams = useSearchParams();
 const uniqueCode = searchParams.get("code")


  const [data, setData] = useState<ApiResponse | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
 
  useEffect(() => {
    const fetchData = async () => {
      try {
         const apiBase = getApiBaseUrl();
        const res = await fetch(
          `${apiBase}/api/test/solution/${uniqueCode}`,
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
  }, [uniqueCode]);

  if (loading) return <div className="p-6 text-center">Loading...</div>;
  if (error || !data)
    return <div className="p-6 text-center text-red-600">{error}</div>;


  const isCorrectQuestion = (q: Question):boolean =>
    q.studentAnswer.selectedOptionIds.some(id =>
      q.correctAnswer.correctOptionIds.includes(id)
    );
 

  const question = data.questions[currentQuestion];


  return (
    <>
      <main>
        <div className="flex flex-col w-full min-h-screen justify-center gap-4">
          
          <div className="flex flex-row items-center w-full shadow m-4 rounded-lg justify-center">
            <div className="p-4">
           <h1 className="text-2xl font-bold">{data.test.title}</h1>
          <p className="text-sm text-gray-500">Solved Test</p>
         </div>
            <div className="ml-auto p-4">
              <h1>
                <span className="text-sm uppercase tracking-widest text-slate-500 font-bold block mb-1">
                  Score:
                </span>
              </h1>
              <span className="text-3xl font-black text-slate-700">
                {data.assignment.score}/{data.questions.length}
              </span>
              <span className="text-slate-400 font-medium ml-2">
                (
                {(
                  (data.assignment.score / data.questions.length) *
                  100
                ).toFixed(1)}
                %)
              </span>
            </div>
          </div>

          <div className="flex-1 items-center w-full rounded-lg border-gray-500">
            <div className="flex flex-wrap justify-center gap-1 sm:gap-1 md:gap-2 lg:gap-3 mb-4 max-w-full sm:max-w-[640px] md:max-w-[900px] lg:max-w-[1200px] mx-auto">
              <div></div>
              {data.questions.map((question, index) => (
                <button
                  key={question.id}
                  onClick={() => setCurrentQuestion(index)}
                  className={`bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 w-15 h-10 rounded-full flex items-center justify-center
                    ${
                        currentQuestion === index ? isCorrectQuestion(question)
                          ? "ring-2 ring-green-500 ring-offset-2 bg-green-100"
                          : "ring-2 ring-red-500 ring-offset-2 bg-red-100" : ""
                      }
                    `}
                >
                  <span
                    className={
                      isCorrectQuestion(question)
                        ? `text-green-600 font-bold`
                        : `text-red-600 font-bold`
                       
                    }
                  >
                    {index+1}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex-1 items-center w-full bg-white m-4 p-4 rounded-lg shadow-lg border-b border-gray-500">
              <MarkdownContent content={question.text} className="font-bold" />

              <p className='text-sm text-red-700 tracking-tight'> <span>{question.studentAnswer.selectedOptionIds.length==0 && (<span>(you skipped this question)</span>)}</span></p>
              
              <div className="m-4">
                {question.options.map(op => {
                  const isSelected =
                    question.studentAnswer.selectedOptionIds.includes(op.id);
                  const isCorrect =
                    question.correctAnswer.correctOptionIds.includes(op.id);
                  
                  return (
                    <>
                    <label
                      key={op.id}
                      className={`flex items-center gap-2 p-2 border rounded mb-2 cursor-pointer hover:bg-gray-100 w-full shadow-sm rounded-lg space-x-2 break-all ${isSelected ? `border-gray-500`:  ``} ${isCorrect ? `border-green-600` : ``}`}
                      
                    >
                     
                      <input
                        type="radio"
                        checked={isSelected}
                        readOnly
                        className="focus:ring-0 focus:ring-offset-0 focus:outline-none "
                      />
                      <MarkdownContent
                        content={op.text}
                        className={`${isCorrect ? 'text-green-700 font-bold' : ''} ${isSelected && !isCorrect ? 'text-red-700 font-bold' : ''} [&_p]:m-0`}
                      />

                      <span className="ml-auto ">
                        {isCorrect && (
                          <span className="text-green-700 pl-25">
                            Correct answer
                          </span>
                        )}
                      </span>
                      <span className="ml-auto">
                        {isSelected&&!isCorrect && (
                          <span className="text-red-500">
                            selected answer
                          </span>
                        )}
                      </span>
                    </label>
                    </>
                  );
                })}

                <div className="flex justify-between mt-6">
                  <button
                    className="px-4 py-2 bg-gray-500 text-white rounded-lg disabled:opacity-50"
                    onClick={() =>
                      setCurrentQuestion(prev => prev - 1)
                    }
                    disabled={currentQuestion === 0}
                  >
                    Prev
                  </button>
                  <button  className="px-4 py-2 bg-gray-700 text-white rounded-lg ">
                    <Link href="/dashboard">Go to Dashboard</Link>
                  </button>

                  <button
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50"
                    onClick={() =>
                      setCurrentQuestion(prev => prev + 1)
                    }
                    disabled={
                      currentQuestion === data.questions.length - 1
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

export default function SolvedTestPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center">Loading...</div>}>
      <SolvedTestPageContent />
    </Suspense>
  );
}
