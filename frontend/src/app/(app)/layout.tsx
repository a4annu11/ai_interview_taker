"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { RootState } from "@/redux/store";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    
    // Check local storage directly in case redux hasn't hydrated yet
    const token = localStorage.getItem("token");
    
    if (!isAuthenticated && !token) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  if (!isMounted) {
    return null; // or a loading spinner
  }

  // We could still briefly show children if token exists but redux is hydrating,
  // which is fine since ReduxProvider handles hydration synchronously.
  
  return (
    <div className="flex-1 flex flex-col w-full">
      {/* Navbar Overhaul to frosted light glass */}
      <nav className="w-full px-6 py-4 border-b border-white/50 bg-white/20 backdrop-blur-md flex justify-between items-center shadow-sm relative z-20">
        <div className="font-extrabold text-xl text-gradient-indigo">AI Interview Taker</div>
        <button 
          onClick={() => {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.href = "/login";
          }}
          className="text-sm font-semibold text-slate-600 hover:text-indigo-600 px-4 py-2 rounded-xl bg-white/40 hover:bg-white/80 border border-slate-200/60 hover:border-indigo-100 shadow-sm transition-all active:scale-[0.98]"
        >
          Logout
        </button>
      </nav>
      
      <main className="flex-1 overflow-y-auto relative z-10">
        {children}
      </main>
    </div>
  );
}
