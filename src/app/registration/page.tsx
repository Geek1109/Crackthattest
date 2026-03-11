"use client"
import Link from "next/link";
import { useState } from "react";
import { getApiBaseUrl } from "@/lib/apiBase";

const RegistrationPage: React.FC = () => {
  const [info , setInfo] = useState({
      user : '',
      email : '',
      password : ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) =>{
    const { name, value } = e.target;
    setInfo((prev)=>({...prev , [name]: value}));
    
};

const handleSignUp = async () => {
  setLoading(true);
  setError("");
  setSuccess("");
  try {
    const apiBase = getApiBaseUrl();
    const response = await fetch(`${apiBase}/api/auth/student/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: info.user,
        email: info.email,
        password: info.password,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data?.error || "Registration failed. Please try again.");
      return;
    }

    setSuccess("Registration successful. Redirecting to login...");
    setTimeout(() => {
      window.location.href = "/login";
    }, 1200);
  } catch {
    setError("Registration failed. Please try again.");
  } finally {
    setLoading(false);
  }
};
return(
<>
<main className=" max-w-sm max-h-[30rem] h-auto mx-auto border shadow-xl mt-16 rounded-2xl p-8 shadow-sm margin"><h1 className="text-center text-2xl">Create Account</h1><p className="text-center text-sm text-gray-500">Sign up to get started</p> <br />
{/* <label className="block text-gray-500" htmlFor="username">Username</label> */}

<input className="placeholder:text-left w-full pl-3 pr-4 py-1 shadow-none border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-500" type="text" name="user" value={info.user} placeholder="Enter your username" onChange={onInputChange} /> <br /><br />
{/* <label className="block text-gray-500" htmlFor="username">Email</label> */}

<input className="w-full pl-3 pr-4 py-1 shadow-none border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-500" type="text" name="email" value={info.email} placeholder="Enter your email" onChange={onInputChange} /> <br /><br />
{/* <label className="block text-gray-500" htmlFor="username">Password</label> */}

<input className="w-full pl-3 pr-4 py-1 shadow-none border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-500" type="password" name="password" value={info.password} placeholder="Create your password" onChange={onInputChange} required/> <br /><br />
{error ? <p className="text-sm text-red-600 mb-2">{error}</p> : null}
{success ? <p className="text-sm text-green-600 mb-2">{success}</p> : null}
<button className="w-full pr-4 py-2 shadow border border-gray-200 rounded-lg text-center text-md text-white bg-gray-900 hover:bg-[#435663] disabled:opacity-60" onClick={handleSignUp} disabled={loading}>{loading ? "Signing up..." : "Sign up"}</button> <br />
<p className="text-center text-md text-gray-600">Already have an account? <Link className=" text-gray-900 hover:underline" href = "/login">Sign In</Link>. </p>
</main>
</>
);
}
 export default RegistrationPage;
