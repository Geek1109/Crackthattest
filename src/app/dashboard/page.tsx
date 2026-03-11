'use client';
import React, { useEffect, useState } from "react";
import { Brain } from "lucide-react";
import { LayoutDashboard , User, LogOut ,BarChart3} from "lucide-react";
import Link from "next/link";
import { buildApiUrl } from "@/lib/apiBase";


 interface Dashboard{
    id : number,
    name : string,
    email : string,
    userType : string,
    tests : Tests[]
  }
  interface Tests {
    uniqueCode:string,
    TestId: number,
    UserId: number,
    submitted: boolean,
    submittedAt : number | null,
    testScore : number | null,
    maxScore: number | null,
    createdAt : string,
    updatedAt : string,
    test : Test
  }
  interface Test{
    id: number,
    title: string,
    description: string,
    duration: number,
    is_shared: string,
    questionCount: number,
    createdAt: string
  }

const TestDashboard = () => {
  
  const [dashboardData,setDashboarData] = useState<Dashboard|null>(null)
  const [loading,setLoading]=useState(false)
  const [error , setError]=useState<string | null>(null);

  const logOut = ()=>{
    localStorage.removeItem("user")
    localStorage.removeItem("token")
    window.location.href="/login"
  }
  
  useEffect(()=>{
    
    const fetchUserData =async()=>{
      setLoading(true)
      try {
          const token =localStorage.getItem("token")
          if(!token){
            window.location.href="/login"
          }
         const res = await fetch(buildApiUrl(`/api/users/me`),{
          method: "GET",
          headers:{
             Authorization: `Bearer ${token}`,
          }
         });
         if(!res.ok){
          throw new Error(`HTTP error:${res.status}`)
         }

         const json : Dashboard = await res.json();
         setDashboarData(json);
        
      } catch (error) {
        setError("Failed to load test data");
        console.error(error);
      }
     finally{
      setLoading(false);
     }
    } 
    fetchUserData();
  },[])
   if (loading) return <div className="p-6 text-center">Loading...</div>;
  if (error || !dashboardData)
    return <div className="p-6 text-center text-red-600">{error}</div>;

  // console.log(dashboardData?.tests)
  const handleStartTest= (status: boolean, code: string)=>{
    dashboardData?.tests.map((testDetails)=>{
      const uniqueCode = testDetails.uniqueCode
      console.log(status,code)
      console.log(uniqueCode)
      window.open(
        status === true?
         `/solved-test?code=${code}`:`/quiz?code=${code}`
        );
      })
    
   }
   
   
  return (
    <>
     <nav className="bg-gray-200 text-black px-6 py-4 flex justify-between items-center">
      {/* Logo / Brand */}
      <div className="flex items-center space-x-2">
        <LayoutDashboard  size={24} />
        <span className="font-bold text-lg">{dashboardData?.name}</span>
      </div>

      
      {/* User & Logout */}
      <div className="flex items-center space-x-4">
        <Link href="/profile"><User size={24} /></Link>
        <LogOut size={24} className="cursor-pointer hover:text-red-400" onClick={logOut} />
      </div>
    </nav>
    <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
      {dashboardData?.tests.map((test, index) => (
       
        <div
          key={index}
          className="border rounded-lg p-4 hover:shadow transition"
         >
          {/* Icon + Difficulty */}
          <div className="flex items-center justify-between mb-3">
            <div className="bg-gray-100 p-2 rounded">
             {test.submitted === true? <Brain size={20} /> : ``}
            </div>
            
             <div
            
              onClick={() => window.location.href=`/analysisresult?code=${test.uniqueCode}`}
              className="cursor-pointer bg-blue-100 p-2 rounded hover:bg-blue-200"
            >
              <BarChart3 size={20} />
            </div>

            
          </div>

          {/* Title */}
          <h2 className="font-semibold text-lg mb-1">
            {test.test.title}
          </h2>

          {/* Description */}
          <p className="text-sm text-gray-500 mb-3">
            {test.test.description}
          </p>

          {/* Info */}
          <div className="text-sm text-gray-500 flex gap-4 mb-4">
            <span>⏱ {test.test.duration}</span>
            <span>❓ {test.test.questionCount} Qs</span>
          </div>

          {/* Button */}
          <button className="w-full bg-black text-white py-2 rounded hover:bg-gray-800" onClick={() => handleStartTest(test.submitted, test.uniqueCode)}>
            <span>
              {test.submitted === true ? "Review Test" : "Start Test"}
            </span>
          </button>
        </div>
      ))}
    </div>
    </>
  );
};

export default TestDashboard;
