"use client"

import { useState , useRef } from "react";
import Link from "next/link";
// import { GoogleLogin } from "@react-oauth/google";
// import { googleLogout } from "@react-oauth/google";
import { Eye, EyeOff } from "lucide-react";
import { getApiBaseUrl } from '@/lib/apiBase';

const LoginPage : React.FC = () =>{
  const input2Ref = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
   const [loading, setLoading] = useState(false);
   const [error, setError] = useState("");
   const [showPassword,setshowPassword]=useState(false)
  //  const handleshowPassword = ()=>{
  //   const [showPassword,setshowPassword]=useState(false)
  //   setshowPassword(true)
  //  }

    const handleSignIn =async() => {
      setLoading(true);
      setError("");
      try {
        const apiBase = getApiBaseUrl();
        const response = await fetch(`${apiBase}/api/auth/student/login`, {
          method: "POST",
          headers:{
            "Content-Type": "application/json",
          },
          body: JSON.stringify({email, password})
        });
        const data = await response.json();
        if (!response.ok) {
          setError(data?.error || "Login failed. Please try again.");
        } else {
          // Save token and user info as needed
          localStorage.setItem("token", data.token);
          localStorage.setItem("user", JSON.stringify(data.user));
          window.location.href = "/dashboard";
        }
      } catch (error) {
        setError("Login failed. Please try again.");
        setLoading(false);
        console.error(error);
      }
  
    }
     if (loading) return <div className="p-6 text-center">Loading...</div>;
  if (error )
    return <div className="p-6 text-center text-red-600">{error}</div>;


//  function decodeJwt(token: string) {
//   const base64Url = token.split(".")[1];
//   const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
//   return JSON.parse(atob(base64));
// }

return(
<>
<script src="https://accounts.google.com/gsi/client" async defer></script>

<main className=" max-w-md max-h-[30rem] h-auto mx-auto border shadow-xl mt-16 rounded-2xl p-8 shadow-sm margin"><h1 className="text-center text-2xl">Welcome back!</h1><p className="text-center text-sm text-gray-500">Please sign in to continue</p> <br />
 {/* <GoogleLogin
      onSuccess={(response) => {
        const user = decodeJwt(response.credential!);
        console.log("User:", user);

        // Save user (frontend only)
        localStorage.setItem("googleUser", JSON.stringify(user));
        window.location.href = "/dashboard";
      }}
      onError={() => {
        console.log("Login Failed");
      }}
    />
    <div className="flex items-center justify-center gap-2 p-3">
      <div className=" flex-1 border-b border-gray-400"></div>
      <h3 className="text-center text-xl p-3 font-mono  ">Or</h3> 
      <div className="flex-1 border-b border-gray-400"></div>
    </div> */}
<input className="placeholder:text-left w-full pl-3 pr-4 py-1 shadow-none border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-500" type="text" 
onKeyDown={(e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      input2Ref.current?.focus();
    }
  }}
placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} /> <br /><br />
<div className="relative w-full">
<input className="w-full pl-3 pr-4 py-1 shadow-none border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-500" type={showPassword==true ?  "text" : "password"} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} ref={input2Ref} /><span className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500" >  {!showPassword ? <Eye size={18}  onClick={()=> setshowPassword(!showPassword)} /> : <EyeOff size={18}  onClick={()=> setshowPassword(!showPassword)} />}
</span>
</div>
<br />
<button className="w-full p-3 pr-4 py-2 shadow border border-gray-200 rounded-lg text-center text-md text-white bg-gray-900 hover:bg-[#435663]" onClick={handleSignIn}>Sign In </button> <br />

 {/* <button
      onClick={() => {
        googleLogout();
        localStorage.removeItem("googleUser");
        window.location.href = "/";
      }}
    >
      Logout
    </button> */}
<p className="text-center p-2 text-md text-gray-600">Want to create an account <Link className=" text-gray-900 hover:underline" href = "/registration">Sign Up</Link>. </p>
<div className="flex items-center justify-center">
<Link href = "/forgotpassword" className="text-md text-blue-600 hover:underline">Forgot Password?</Link>
</div>
</main>
</>
);
}
export default LoginPage;