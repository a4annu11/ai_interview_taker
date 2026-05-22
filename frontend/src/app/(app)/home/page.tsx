"use client";

import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { RootState } from "@/redux/store";
import { updateUser } from "@/redux/slices/authSlice";
import { api } from "@/lib/apiClient";
import { interviewService } from "@/services/interviewService";
import { 
  Sparkles, 
  Award, 
  Brain, 
  History, 
  TrendingUp, 
  Play, 
  ArrowRight, 
  X, 
  Loader2,
  Lock
} from "lucide-react";
import toast from "react-hot-toast";

interface DashboardData {
  totalInterviews: number;
  averageScore: number;
  bestScore: number;
  recentInterviews: Array<{
    _id: string;
    role: string;
    difficulty: string;
    status: string;
    finalScore?: number;
    createdAt: string;
  }>;
  credits: number;
}

export default function HomePage() {
  const { currentUser } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const router = useRouter();

  // State
  const [stats, setStats] = useState<DashboardData | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [role, setRole] = useState("");
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [startingInterview, setStartingInterview] = useState(false);

  // Suggested roles for quick selection
  const suggestedRoles = [
    "Frontend Engineer",
    "Backend Developer",
    "Fullstack Engineer",
    "Data Scientist",
    "Product Manager",
    "DevOps Engineer"
  ];

  // Fetch Dashboard Stats
  const fetchDashboardData = async () => {
    try {
      setLoadingStats(true);
      const response = await api.get("/user/dashboard");
      if (response && response.data) {
        setStats(response.data);
        // Sync credits with currentUser state
        dispatch(updateUser({ credits: response.data.credits }));
      }
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
      toast.error("Could not fetch latest dashboard statistics.");
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Handle Launching Mock Interview
  const handleStartInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.trim()) {
      toast.error("Please specify a target job role.");
      return;
    }

    if (stats && stats.credits <= 0) {
      toast.error("Insufficient credits! Please recharge your account.");
      return;
    }

    try {
      setStartingInterview(true);
      const response = await interviewService.startInterview(role.trim(), difficulty);
      toast.success("Interview initialized! Redirecting to live room...");
      
      // Update local credits count
      if (stats) {
        setStats({
          ...stats,
          credits: response.data.creditsRemaining
        });
        dispatch(updateUser({ credits: response.data.creditsRemaining }));
      }

      // Close modal and redirect
      setIsModalOpen(false);
      router.push(`/interview/${response.data.interview._id}`);
    } catch (error: any) {
      console.error(error);
      const errorMsg = error?.message || "Failed to start mock interview session.";
      toast.error(errorMsg);
    } finally {
      setStartingInterview(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 relative z-10">
      
      {/* 1. Welcoming Hero Panel */}
      <div className="glass-card rounded-3xl p-8 md:p-10 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="relative z-10 space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> AI Co-Pilot Ready
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-800 leading-tight">
            Welcome back, <span className="text-gradient-indigo">{currentUser?.name || "Professional"}</span>!
          </h1>
          <p className="text-slate-500 font-medium text-lg leading-relaxed">
            Practice realistic AI-driven interview scenarios tailored to your role. Get immediate score analytics and expert suggestions.
          </p>
        </div>

        {/* Credits Badge / Action Card */}
        <div className="relative z-10 bg-white/60 backdrop-blur-md border border-white/80 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center text-center min-w-[200px] shrink-0">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Available Credits</span>
          <span className="text-4xl font-extrabold text-indigo-600 my-2">
            {loadingStats ? "..." : stats?.credits ?? 0}
          </span>
          <span className="text-xs text-slate-400 font-semibold mb-4">1 Credit = 1 Live Interview Session</span>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full text-sm font-semibold text-white px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-200 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-white" /> Start Practice
          </button>
        </div>
      </div>

      {/* 2. Dashboard Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Interviews */}
        <div className="glass-card rounded-2xl p-6 shadow-sm flex items-center gap-5 hover:glass-card-hover">
          <div className="p-4 rounded-xl bg-indigo-500/10 text-indigo-600">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Interviews</p>
            <h3 className="text-2xl font-black text-slate-800 mt-1">
              {loadingStats ? "..." : stats?.totalInterviews ?? 0}
            </h3>
          </div>
        </div>

        {/* Average score */}
        <div className="glass-card rounded-2xl p-6 shadow-sm flex items-center gap-5 hover:glass-card-hover">
          <div className="p-4 rounded-xl bg-emerald-500/10 text-emerald-600">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Average Evaluation</p>
            <div className="flex items-baseline gap-2 mt-1">
              <h3 className="text-2xl font-black text-slate-800">
                {loadingStats ? "..." : (stats?.averageScore ? `${stats.averageScore}%` : "0%")}
              </h3>
            </div>
          </div>
        </div>

        {/* Best Score */}
        <div className="glass-card rounded-2xl p-6 shadow-sm flex items-center gap-5 hover:glass-card-hover">
          <div className="p-4 rounded-xl bg-amber-500/10 text-amber-600">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Personal Best</p>
            <h3 className="text-2xl font-black text-slate-800 mt-1">
              {loadingStats ? "..." : (stats?.bestScore ? `${stats.bestScore}%` : "N/A")}
            </h3>
          </div>
        </div>
      </div>

      {/* 3. Main Actions & History Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Start Session Action Cards */}
        <div className="lg:col-span-1 space-y-6">
          <div 
            onClick={() => setIsModalOpen(true)}
            className="bg-gradient-to-br from-indigo-500/90 to-violet-600/90 hover:from-indigo-600 hover:to-violet-700 p-8 rounded-2xl text-white shadow-lg shadow-indigo-100 hover:shadow-indigo-200 transition-all cursor-pointer group flex flex-col justify-between min-h-[220px] relative overflow-hidden active:scale-[0.99]"
          >
            <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
              <Brain className="w-48 h-48" />
            </div>
            
            <div className="p-3 bg-white/10 rounded-xl w-fit">
              <Play className="w-6 h-6 fill-white" />
            </div>
            
            <div className="space-y-2 mt-8">
              <h3 className="text-2xl font-bold">New AI Session</h3>
              <p className="text-white/85 text-sm font-medium leading-relaxed">
                Launch a customized, intelligent interview in seconds. Dynamic questions customized directly to your response.
              </p>
            </div>
            
            <div className="mt-4 flex items-center gap-2 text-sm font-bold text-white group-hover:gap-3 transition-all duration-300">
              Launch Interview Room <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-white/50 text-slate-700">
            <h4 className="font-extrabold text-slate-800 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" /> How it works
            </h4>
            <ul className="space-y-3 text-sm font-medium text-slate-500">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 font-bold flex items-center justify-center shrink-0 mt-0.5 text-xs">1</span>
                <span>Configure your job role and desired experience standard.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 font-bold flex items-center justify-center shrink-0 mt-0.5 text-xs">2</span>
                <span>Speak or type responses. The AI reacts with personalized follow-up prompts.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 font-bold flex items-center justify-center shrink-0 mt-0.5 text-xs">3</span>
                <span>Receive instant metrics, deep analytical strengths, and career reports.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Side: History / Recent activity */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2">
              <History className="w-5 h-5 text-slate-400" /> Recent Mock Interviews
            </h2>
          </div>

          {loadingStats ? (
            <div className="glass-card rounded-2xl p-12 text-center flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-3" />
              <p className="text-slate-400 font-bold">Synchronizing history log...</p>
            </div>
          ) : !stats || stats.recentInterviews.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center text-slate-400">
              <Brain className="w-12 h-12 mx-auto text-slate-300 mb-4 animate-float" />
              <h3 className="text-lg font-bold text-slate-600 mb-1">No Interviews Yet</h3>
              <p className="text-sm font-semibold max-w-sm mx-auto mb-5 leading-relaxed">
                Take your first step towards dream role success by setting up your first mock interview.
              </p>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="text-sm font-bold text-indigo-600 px-5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 hover:text-indigo-700 transition-all"
              >
                Configure First Interview
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.recentInterviews.map((session) => (
                <div 
                  key={session._id} 
                  className="glass-card rounded-2xl p-5 hover:glass-card-hover flex items-center justify-between border border-white/70"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-slate-800 text-lg leading-none">{session.role}</h4>
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        session.difficulty === "Advanced" 
                          ? "bg-rose-100 text-rose-700" 
                          : session.difficulty === "Intermediate"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}>
                        {session.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-medium">
                      Date: {new Date(session.createdAt).toLocaleDateString(undefined, { 
                        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    {session.status === "completed" ? (
                      <div className="text-right flex items-center gap-4">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Score</p>
                          <span className="text-xl font-black text-indigo-600">{session.finalScore ?? 0}%</span>
                        </div>
                        <button 
                          onClick={() => router.push(`/interview/${session._id}`)}
                          className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-indigo-600 bg-white/60 hover:bg-white border border-slate-200 hover:border-indigo-200 rounded-xl transition-all shadow-sm active:scale-95"
                        >
                          View Report
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 text-xs font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" /> In Progress
                        </span>
                        <button 
                          onClick={() => router.push(`/interview/${session._id}`)}
                          className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-1"
                        >
                          Resume <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Elegant Blur Backdrop Configuration Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-md animate-in fade-in duration-300">
          <div className="glass-card rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative border border-white/60 bg-white/70 overflow-hidden flex flex-col justify-between animate-in zoom-in-95 duration-300">
            
            {/* Background design glow */}
            <div className="absolute top-[-30%] left-[-20%] w-[200px] h-[200px] rounded-full bg-indigo-300/40 blur-2xl pointer-events-none" />

            <div className="flex justify-between items-center relative z-10 mb-6">
              <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-600" /> Interview Setup
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStartInterview} className="space-y-6 relative z-10">
              
              {/* Job Role Field */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600">What job role is this interview for?</label>
                <input 
                  type="text" 
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Senior React Developer, UI/UX Designer..."
                  required
                  className="w-full px-4 py-3 rounded-xl text-slate-800 placeholder-slate-400 outline-none text-sm font-medium glass-input focus:glass-input-focus"
                />
                
                {/* Suggested Chips */}
                <div className="flex flex-wrap gap-2 pt-1.5">
                  {suggestedRoles.map((suggestedRole) => (
                    <button
                      key={suggestedRole}
                      type="button"
                      onClick={() => setRole(suggestedRole)}
                      className={`text-xs px-2.5 py-1.5 rounded-lg border font-semibold transition-all ${
                        role === suggestedRole 
                          ? "bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm"
                          : "bg-white/40 border-slate-200 text-slate-500 hover:bg-white/80"
                      }`}
                    >
                      {suggestedRole}
                    </button>
                  ))}
                </div>
              </div>

              {/* Experience / Difficulty Level Field */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-600">Select standard difficulty level:</label>
                <div className="grid grid-cols-3 gap-3">
                  {(["Beginner", "Intermediate", "Advanced"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`py-3.5 px-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                        difficulty === lvl
                          ? "bg-white border-indigo-500 text-indigo-700 shadow-lg shadow-indigo-100 ring-2 ring-indigo-500/20"
                          : "bg-white/40 border-slate-200/80 text-slate-500 hover:bg-white/70"
                      }`}
                    >
                      <span className="text-sm font-black leading-none">{lvl}</span>
                      <span className="text-[9px] text-slate-400 font-semibold leading-none">
                        {lvl === "Beginner" ? "Entry Level" : lvl === "Intermediate" ? "Mid-Level" : "Expert Level"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Credit consumption disclaimer */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 text-xs font-semibold leading-relaxed flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-900">Session Launch Authorization</p>
                  <p className="text-amber-800/90 mt-0.5">Starting this interview will consume <strong className="font-extrabold">1 credit</strong>. Make sure you are in a quiet room with a functioning microphone.</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 px-4 font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all text-sm text-center active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={startingInterview || !role.trim()}
                  className="flex-1 py-3 px-4 font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-100 rounded-xl transition-all text-sm flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {startingInterview ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Starting...
                    </>
                  ) : (
                    <>
                      Start Practice <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
