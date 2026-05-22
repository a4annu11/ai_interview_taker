import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
      <div className="max-w-3xl space-y-8 backdrop-blur-sm bg-slate-900/40 p-12 rounded-3xl border border-slate-700/50 shadow-2xl">
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
          Ace Your Next Interview
        </h1>
        <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Experience AI-driven mock interviews tailored to your role. Get real-time feedback, improve your confidence, and land your dream job faster.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
          <Link
            href="/login"
            className="px-8 py-4 w-full sm:w-auto rounded-full bg-blue-600 hover:bg-blue-500 text-white font-medium transition-all shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_30px_rgba(37,99,235,0.6)]"
          >
            Log In
          </Link>
          <Link
            href="/signup"
            className="px-8 py-4 w-full sm:w-auto rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium border border-slate-600 transition-all"
          >
            Create Account
          </Link>
        </div>
      </div>
    </main>
  );
}
