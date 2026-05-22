import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import ReduxProvider from "@/components/providers/ReduxProvider";
import { Toaster } from "react-hot-toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Interview Taker",
  description: "Ace your interviews with AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-screen overflow-x-hidden bg-[#f8fafc] text-slate-800">

        {/* ========================================= */}
        {/* PREMIUM BACKGROUND SYSTEM */}
        {/* ========================================= */}

        {/* Main Gradient Background */}
        <div className="fixed inset-0 -z-50 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.12),transparent_25%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.12),transparent_25%),linear-gradient(to_bottom_right,#f8fafc,#eef2ff,#f8fafc)]" />

        {/* Grid Overlay */}
        <div className="fixed inset-0 -z-40 opacity-[0.35]">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `
                linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)
              `,
              backgroundSize: "42px 42px",
              maskImage:
                "radial-gradient(circle at center, black, transparent 85%)",
              WebkitMaskImage:
                "radial-gradient(circle at center, black, transparent 85%)",
            }}
          />
        </div>

        {/* Floating Glow Orbs */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none -z-30">

          {/* Indigo Orb */}
          <div className="absolute top-[-10%] left-[-5%] w-[38rem] h-[38rem] rounded-full bg-indigo-300/30 blur-[140px] animate-pulse duration-[10000ms]" />

          {/* Sky Orb */}
          <div className="absolute bottom-[-10%] right-[-10%] w-[42rem] h-[42rem] rounded-full bg-sky-300/30 blur-[150px] animate-pulse duration-[12000ms]" />

          {/* Violet Orb */}
          <div className="absolute top-[40%] left-[30%] w-[30rem] h-[30rem] rounded-full bg-violet-300/20 blur-[130px]" />

          {/* Soft White Ambient Light */}
          <div className="absolute top-[15%] right-[25%] w-[18rem] h-[18rem] rounded-full bg-white/40 blur-[100px]" />
        </div>

        {/* Noise Texture Overlay */}
        <div
          className="fixed inset-0 -z-20 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              "url('https://grainy-gradients.vercel.app/noise.svg')",
          }}
        />

        {/* ========================================= */}
        {/* APP CONTENT */}
        {/* ========================================= */}

        <ReduxProvider>

          {/* Main App Wrapper */}
          <div className="relative z-10 flex min-h-screen flex-col">
            {children}
          </div>

          {/* ========================================= */}
          {/* PREMIUM TOASTER */}
          {/* ========================================= */}

          <Toaster
            position="bottom-right"
            gutter={12}
            toastOptions={{
              duration: 4000,

              style: {
                background: "rgba(255, 255, 255, 0.65)",
                color: "#0f172a",

                backdropFilter: "blur(24px)",
                WebkitBackdropFilter: "blur(24px)",

                border: "1px solid rgba(255,255,255,0.75)",

                borderRadius: "22px",

                padding: "14px 18px",

                fontSize: "14px",
                fontWeight: "600",

                boxShadow:
                  "0 10px 40px rgba(15,23,42,0.08), inset 0 1px 1px rgba(255,255,255,0.4)",
              },

              success: {
                iconTheme: {
                  primary: "#4f46e5",
                  secondary: "#ffffff",
                },
              },

              error: {
                iconTheme: {
                  primary: "#ef4444",
                  secondary: "#ffffff",
                },
              },
            }}
          />

        </ReduxProvider>
      </body>
    </html>
  );
}