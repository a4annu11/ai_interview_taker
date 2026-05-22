"use client";

import { useEffect, useState, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import { interviewService, Interview, InterviewMessage } from "@/services/interviewService";
import {
  Brain,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Loader2,
  AlertCircle,
  TrendingUp,
  Award,
  BookOpen,
  ArrowLeft,
  CheckCircle,
  HelpCircle,
  ThumbsUp,
  Activity,
  History
} from "lucide-react";
import toast from "react-hot-toast";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function InterviewRoomPage({ params }: PageProps) {
  const { id: interviewId } = use(params);
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Core Data State
  const [interview, setInterview] = useState<Interview | null>(null);
  const [messages, setMessages] = useState<InterviewMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Live Socket & Status State
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  
  // Form State
  const [inputText, setInputText] = useState("");
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);

  // Voice / Browser Features Toggles
  const [voiceReadoutEnabled, setVoiceReadoutEnabled] = useState(true);
  const [micActive, setMicActive] = useState(false);

  // Speech Recognition Reference
  const recognitionRef = useRef<any>(null);

  // Synchronized Refs to completely prevent stale closures in real-time callbacks
  const socketRef = useRef<Socket | null>(null);
  const isListeningRef = useRef(false);
  const activeMessageIdRef = useRef<string | null>(null);
  const inputTextRef = useRef("");
  const isComponentMountedRef = useRef(true);

  // Component mount tracker & clean unmount
  useEffect(() => {
    isComponentMountedRef.current = true;
    return () => {
      isComponentMountedRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch (e) {}
      }
    };
  }, []);

  const updateActiveMessageId = (id: string | null) => {
    setActiveMessageId(id);
    activeMessageIdRef.current = id;
  };

  // Load interview details from database
  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const res = await interviewService.getInterviewDetails(interviewId);
        setInterview(res.data.interview);
        setMessages(res.data.messages);
        
        // Find latest message without answer to act as active
        const openMsg = [...res.data.messages]
          .reverse()
          .find((m) => !m.answer);
        if (openMsg) {
          updateActiveMessageId(openMsg._id);
        }
      } catch (err: any) {
        console.error(err);
        setError("Failed to fetch interview details. It may not exist or you might not be authorized.");
        toast.error("Error loading mock interview details.");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [interviewId]);

  // Setup Web Speech API (Speech Recognition)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
          let interimTranscript = "";
          let finalTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            setInputText((prev) => {
              const nextVal = prev + (prev ? " " : "") + finalTranscript;
              inputTextRef.current = nextVal;
              return nextVal;
            });
          }
        };

        recognition.onerror = (event: any) => {
          if (event.error === "no-speech") {
            // Quietly handle standard silent timeouts to prevent overlay
            console.warn("Speech recognition: silent timeout, no speech detected.");
            return;
          }
          console.error("Speech recognition error:", event.error);
          toast.error(`Mic error: ${event.error}`);
          setMicActive(false);
        };

        recognition.onend = () => {
          if (micActive && isComponentMountedRef.current && isListeningRef.current) {
            // Keep listening if user still wants mic active and Sophia is listening
            try {
              recognitionRef.current.start();
            } catch (e) {
              // already running
            }
          } else {
            setMicActive(false);
          }
        };

        recognitionRef.current = recognition;
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [micActive]);

  // Speech Recognition start/stop watcher
  useEffect(() => {
    if (!recognitionRef.current) return;

    if (micActive && isListening) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        // already running
      }
    } else {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // already stopped
      }
    }
  }, [micActive, isListening]);

  // Text-To-Speech reader
  const speak = (text: string) => {
    if (!voiceReadoutEnabled || typeof window === "undefined" || !window.speechSynthesis) return;

    window.speechSynthesis.cancel(); // cancel current speech
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Choose professional english female voice if available
    const voices = window.speechSynthesis.getVoices();
    const bestVoice = voices.find(v => v.lang.includes("en-US") && v.name.toLowerCase().includes("female")) || 
                      voices.find(v => v.lang.includes("en"));
    if (bestVoice) {
      utterance.voice = bestVoice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    utterance.onend = () => {
      // Toggle speaking visual indicator off
      setIsSpeaking(false);
    };

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Socket Connection Setup
  useEffect(() => {
    if (loading || error || !interview || interview.status === "completed") return;

    let socketUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    // Clean socket URL: strip literal double quotes if present and strip trailing "/api"
    socketUrl = socketUrl.replace(/^"(.*)"$/, "$1");
    if (socketUrl.endsWith("/api")) {
      socketUrl = socketUrl.slice(0, -4);
    } else if (socketUrl.endsWith("/api/")) {
      socketUrl = socketUrl.slice(0, -5);
    }

    // Initialize socket connection
    const newSocket = io(socketUrl, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });

    setSocket(newSocket);
    socketRef.current = newSocket;

    // Join room
    newSocket.emit("join_interview", { interviewId });

    // If starting fresh (no messages generated yet), trigger first question
    if (messages.length === 0) {
      setIsThinking(true);
      newSocket.emit("start_interview", { interviewId });
    }

    // Socket Event Handlers
    newSocket.on("ai_speaking", ({ isSpeaking: active }) => {
      setIsSpeaking(active);
    });

    newSocket.on("ai_listening", ({ isListening: active }) => {
      setIsListening(active);
      isListeningRef.current = active;
      if (active) {
        setIsThinking(false);
      }
    });

    newSocket.on("question_generated", ({ question, messageId }) => {
      setIsThinking(false);
      updateActiveMessageId(messageId);
      
      const newMsg: InterviewMessage = {
        _id: messageId,
        interviewId,
        question,
        createdAt: new Date().toISOString()
      };
      
      setMessages((prev) => [...prev, newMsg]);
      speak(question);
    });

    newSocket.on("answer_feedback", ({ feedback, score }) => {
      setMessages((prev) => 
        prev.map((msg) => 
          msg._id === activeMessageIdRef.current 
            ? { ...msg, feedback, score } 
            : msg
        )
      );
    });

    newSocket.on("interview_completed", ({ report }) => {
      setIsThinking(false);
      setIsSpeaking(false);
      setIsListening(false);
      isListeningRef.current = false;
      toast.success("Interview completed! Generating report...");
      
      // Update interview status to display report
      setInterview((prev) => prev ? {
        ...prev,
        status: "completed",
        finalScore: report.finalScore,
        technicalScore: report.technicalScore,
        communicationScore: report.communicationScore,
        confidenceScore: report.confidenceScore,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        suggestions: report.suggestions
      } : null);
    });

    newSocket.on("error", ({ message }) => {
      toast.error(message || "An unexpected error occurred in real-time server.");
      setIsThinking(false);
    });

    // Cleanup on unmount
    return () => {
      newSocket.disconnect();
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [loading, error, interviewId]);

  // Scroll to bottom helper
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  // Handle Submitting Answer (Uses Ref synchronizer to prevent closure bugs)
  const handleSendAnswer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const textToSend = inputTextRef.current.trim();
    const currentActiveId = activeMessageIdRef.current;
    const currentSocket = socketRef.current;

    if (!textToSend) return;
    if (!currentActiveId || !currentSocket) {
      toast.error("AI is not listening. Wait for a question.");
      return;
    }

    // Reset input states
    setInputText("");
    inputTextRef.current = "";
    
    setIsListening(false);
    isListeningRef.current = false;
    
    setIsThinking(true);

    // Emit user answer to socket
    currentSocket.emit("user_answer", {
      interviewId,
      messageId: currentActiveId,
      answer: textToSend
    });

    // Optimistically update active message in transcript
    setMessages((prev) => 
      prev.map((msg) => 
        msg._id === currentActiveId 
          ? { ...msg, answer: textToSend } 
          : msg
      )
    );
  };

  // Auto-submit voice responses after 3 seconds of silence
  const autoSendTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!micActive || !inputText.trim() || !isListening) {
      if (autoSendTimerRef.current) {
        clearTimeout(autoSendTimerRef.current);
      }
      return;
    }

    if (autoSendTimerRef.current) {
      clearTimeout(autoSendTimerRef.current);
    }

    autoSendTimerRef.current = setTimeout(() => {
      handleSendAnswer();
      toast.success("Response auto-submitted after silence.", { id: "auto-send" });
    }, 3000); // 3 seconds silence

    return () => {
      if (autoSendTimerRef.current) {
        clearTimeout(autoSendTimerRef.current);
      }
    };
  }, [inputText, micActive, isListening]);

  // End Interview manually
  const handleEndInterview = () => {
    if (!socket) return;
    
    const confirmEnd = window.confirm("Are you sure you want to end this interview? Your report will be calculated based on answered questions.");
    if (!confirmEnd) return;

    setIsThinking(true);
    socket.emit("end_interview", { interviewId });
  };

  // Trigger speech engine manually to read question
  const handleReplayQuestion = (text: string) => {
    speak(text);
  };

  // Toggle voice readout setting
  const toggleVoiceReadout = () => {
    if (voiceReadoutEnabled) {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsSpeaking(false);
    }
    setVoiceReadoutEnabled(!voiceReadoutEnabled);
    toast.success(!voiceReadoutEnabled ? "Voice audio readout enabled." : "Voice audio readout muted.");
  };

  // Toggle microphone active
  const toggleMic = () => {
    if (!recognitionRef.current) {
      toast.error("Web Speech Recognition is not supported in this browser. Try Chrome/Edge or type your answers.");
      return;
    }
    const nextState = !micActive;
    setMicActive(nextState);
    toast.success(nextState ? "Microphone active. Speak your answer!" : "Microphone turned off.");
  };

  // ----------------------------------------------------
  // RENDERS
  // ----------------------------------------------------

  // 1. Loading screen
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[70vh]">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <h3 className="text-xl font-bold text-slate-800">Synchronizing Session...</h3>
        <p className="text-slate-400 font-semibold text-sm mt-1">Fetching records and configuring socket handshake.</p>
      </div>
    );
  }

  // 2. Error screen
  if (error || !interview) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[70vh] max-w-md mx-auto space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 animate-bounce" />
        <h3 className="text-2xl font-black text-slate-800">Session Error</h3>
        <p className="text-slate-500 font-medium leading-relaxed">{error || "Interview details could not be loaded."}</p>
        <button
          onClick={() => router.push("/home")}
          className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-md shadow-indigo-100 hover:bg-indigo-700 transition-all text-sm flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Dashboard
        </button>
      </div>
    );
  }

  // 3. Completed Evaluation Report Screen
  if (interview.status === "completed") {
    return (
      <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-16">
        
        {/* Navigation & Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <button 
            onClick={() => router.push("/home")}
            className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-indigo-600 bg-white/60 hover:bg-white px-4 py-2 border border-slate-200 rounded-xl w-fit transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
          
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-black uppercase tracking-wider rounded-full">
              Complete
            </span>
            <span className="text-xs text-slate-400 font-bold">ID: {interview._id.slice(-6)}</span>
          </div>
        </div>

        {/* Report Overview Panel */}
        <div className="glass-card rounded-3xl p-8 md:p-10 border border-white/60 bg-white/50 shadow-xl flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
          
          {/* Circular Final Score Progress Ring */}
          <div className="relative flex items-center justify-center shrink-0 w-[180px] h-[180px]">
            {/* SVG Progress Circle */}
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="90"
                cy="90"
                r="74"
                className="stroke-slate-100"
                strokeWidth="14"
                fill="transparent"
              />
              <circle
                cx="90"
                cy="90"
                r="74"
                className="stroke-indigo-600"
                strokeWidth="14"
                fill="transparent"
                strokeDasharray={465}
                strokeDashoffset={465 - (465 * (interview.finalScore ?? 0)) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none block">Overall Score</span>
              <span className="text-4xl font-black text-slate-800 leading-none block mt-1">{interview.finalScore}%</span>
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 space-y-4">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-800 leading-tight">Evaluation Report</h1>
              <p className="text-indigo-600 font-bold text-lg mt-1">{interview.role} ({interview.difficulty})</p>
            </div>
            
            <p className="text-slate-500 font-medium text-sm leading-relaxed">
              Congratulations! You completed your live interactive AI mock interview. Below is a complete breakdown of your metrics, strengths, areas of weakness, and professional suggestions to optimize your next performance.
            </p>
          </div>
        </div>

        {/* Triple Competency Scores */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Tech Score */}
          <div className="glass-card p-6 rounded-2xl flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center mb-3">
              <Brain className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Technical Accuracy</span>
            <span className="text-3xl font-black text-slate-800 mt-2">{interview.technicalScore}%</span>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
              <div 
                className="bg-purple-600 h-full rounded-full transition-all duration-1000" 
                style={{ width: `${interview.technicalScore}%` }}
              />
            </div>
          </div>

          {/* Comm Score */}
          <div className="glass-card p-6 rounded-2xl flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center mb-3">
              <Volume2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Communication Clarity</span>
            <span className="text-3xl font-black text-slate-800 mt-2">{interview.communicationScore}%</span>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
              <div 
                className="bg-sky-500 h-full rounded-full transition-all duration-1000" 
                style={{ width: `${interview.communicationScore}%` }}
              />
            </div>
          </div>

          {/* Confidence Score */}
          <div className="glass-card p-6 rounded-2xl flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-3">
              <Award className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Confidence Analytics</span>
            <span className="text-3xl font-black text-slate-800 mt-2">{interview.confidenceScore}%</span>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
              <div 
                className="bg-amber-500 h-full rounded-full transition-all duration-1000" 
                style={{ width: `${interview.confidenceScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Strengths & Weaknesses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Strengths */}
          <div className="glass-card rounded-2xl p-6 md:p-8 space-y-4 border-l-4 border-l-emerald-500 bg-white/40">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <ThumbsUp className="w-5 h-5 text-emerald-600" /> Key Strengths
            </h3>
            <ul className="space-y-3.5 text-sm font-semibold text-slate-600">
              {interview.strengths && interview.strengths.length > 0 ? (
                interview.strengths.map((str, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{str}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-400 font-medium italic">No detailed strength indicators found.</li>
              )}
            </ul>
          </div>

          {/* Weaknesses */}
          <div className="glass-card rounded-2xl p-6 md:p-8 space-y-4 border-l-4 border-l-rose-500 bg-white/40">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600" /> Improvement Opportunities
            </h3>
            <ul className="space-y-3.5 text-sm font-semibold text-slate-600">
              {interview.weaknesses && interview.weaknesses.length > 0 ? (
                interview.weaknesses.map((weak, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-2" />
                    <span>{weak}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-400 font-medium italic">No critical errors highlighted!</li>
              )}
            </ul>
          </div>
        </div>

        {/* suggestions / Tips */}
        <div className="glass-card rounded-2xl p-6 md:p-8 space-y-4 border-l-4 border-l-indigo-500 bg-indigo-50/10">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" /> Expert Actionable Suggestions
          </h3>
          <ul className="space-y-4 text-sm font-semibold text-slate-600">
            {interview.suggestions && interview.suggestions.length > 0 ? (
              interview.suggestions.map((sug, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-600 font-black flex items-center justify-center shrink-0 text-xs">
                    {idx + 1}
                  </span>
                  <span>{sug}</span>
                </li>
              ))
            ) : (
              <li className="text-slate-400 font-medium italic">No suggestions provided.</li>
            )}
          </ul>
        </div>

        {/* Complete Dialogue Q&A History Log */}
        <div className="space-y-4">
          <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <History className="w-5 h-5 text-slate-400" /> Detailed Session Q&A Review
          </h3>

          <div className="space-y-6">
            {messages.map((msg, idx) => (
              <div key={msg._id} className="glass-card rounded-2xl p-6 space-y-4 border border-slate-200/50 bg-white/40">
                <div className="flex items-center justify-between border-b border-slate-200/40 pb-3">
                  <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">Question {idx + 1}</span>
                  {msg.score && (
                    <span className="text-sm font-black text-slate-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                      Score: <strong className="text-indigo-600">{(msg.score).toFixed(1)} / 10</strong>
                    </span>
                  )}
                </div>

                <div className="space-y-3 font-semibold text-sm">
                  {/* AI Question */}
                  <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-100/50">
                    <p className="text-indigo-900 font-extrabold flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wide">
                      <Brain className="w-3.5 h-3.5" /> Sophia (Interviewer):
                    </p>
                    <p className="text-slate-700 leading-relaxed font-medium">{msg.question}</p>
                  </div>

                  {/* User Answer */}
                  <div className="bg-white/60 p-4 rounded-xl border border-slate-100">
                    <p className="text-slate-500 font-bold flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wide">
                      <Mic className="w-3.5 h-3.5" /> Your Response:
                    </p>
                    <p className="text-slate-700 leading-relaxed font-medium">
                      {msg.answer || <span className="text-slate-400 italic">No answer submitted / Skipped</span>}
                    </p>
                  </div>

                  {/* Individual feedback */}
                  {msg.feedback && (
                    <div className="bg-emerald-50/30 p-4 rounded-xl border border-emerald-100/40">
                      <p className="text-emerald-800 font-extrabold flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wide">
                        <CheckCircle className="w-3.5 h-3.5" /> AI Feedback:
                      </p>
                      <p className="text-slate-600 leading-relaxed font-medium">{msg.feedback}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Back Button Center */}
        <div className="pt-6 flex justify-center">
          <button 
            onClick={() => router.push("/home")}
            className="px-10 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold rounded-2xl shadow-lg shadow-indigo-100 transition-all hover:scale-[1.01] active:scale-[0.99]"
          >
            Go Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // 4. Live Mock Interview Room View
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4 animate-in fade-in duration-500 flex flex-col h-auto lg:h-[calc(100vh-100px)] lg:overflow-hidden">
      
      {/* Upper header action bar */}
      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-center gap-4 border border-white/60">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600">
            <Brain className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="font-extrabold text-slate-800 leading-none text-base">{interview.role}</h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 block">Live Mock Session • {interview.difficulty}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Mute toggle button */}
          <button
            onClick={toggleVoiceReadout}
            className={`p-2.5 rounded-xl border transition-all ${
              voiceReadoutEnabled 
                ? "bg-indigo-50 border-indigo-200 text-indigo-600 hover:bg-indigo-100" 
                : "bg-white border-slate-200 text-slate-400 hover:bg-slate-50"
            }`}
            title={voiceReadoutEnabled ? "Mute Voice Readout" : "Enable Voice Readout"}
          >
            {voiceReadoutEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Manually end session */}
          <button
            onClick={handleEndInterview}
            className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-100 hover:border-rose-200 text-rose-600 text-xs font-black uppercase tracking-wider transition-all active:scale-[0.97]"
          >
            End Interview
          </button>
        </div>
      </div>

      {/* Main room layout grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0 lg:overflow-hidden">
        
        {/* Left Hand Column: AI Sophia Holographic Avatar screen */}
        <div className="lg:col-span-5 flex flex-col lg:h-full lg:overflow-hidden">
          <div className="glass-card rounded-3xl p-6 flex-1 border border-white/60 flex flex-col justify-between items-center text-center relative overflow-hidden bg-white/30 min-h-[380px]">
            
            {/* Ambient visual aura */}
            <div className={`absolute w-[280px] h-[280px] rounded-full blur-[80px] transition-all duration-1000 -z-10 ${
              isThinking 
                ? "bg-amber-300/20 top-[10%] left-[20%]" 
                : isSpeaking 
                ? "bg-indigo-400/25 top-[15%] left-[15%]" 
                : "bg-emerald-300/20 bottom-[10%] right-[10%]"
            }`} />

            {/* Avatar Hologram */}
            <div className="w-full flex flex-col items-center justify-center py-6 flex-1">
              
              {/* Interactive Orb Sphere */}
              <div className="relative w-[150px] h-[150px] flex items-center justify-center">
                
                {/* Thinking Orbit */}
                {isThinking && (
                  <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-400 animate-spin duration-[6000ms]" />
                )}

                {/* Pulsing visual circles */}
                <div className={`absolute inset-4 rounded-full transition-all duration-500 flex items-center justify-center ${
                  isThinking
                    ? "bg-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.2)]"
                    : isSpeaking
                    ? "bg-indigo-100 shadow-[0_0_30px_rgba(99,102,241,0.3)] animate-pulse"
                    : "bg-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                }`}>
                  <Brain className={`w-12 h-12 transition-all ${
                    isThinking 
                      ? "text-amber-500" 
                      : isSpeaking 
                      ? "text-indigo-600 scale-105" 
                      : "text-emerald-500"
                  }`} />
                </div>

                {/* Concentric soundwaves for speaking / active mic */}
                {isSpeaking && (
                  <>
                    <div className="absolute inset-[-4px] rounded-full border border-indigo-400/40 animate-ping duration-1000" />
                    <div className="absolute inset-[-14px] rounded-full border border-indigo-300/20 animate-ping duration-[1800ms]" />
                  </>
                )}

                {isListening && micActive && (
                  <>
                    <div className="absolute inset-[-4px] rounded-full border border-emerald-400/40 animate-ping duration-1000" />
                    <div className="absolute inset-[-12px] rounded-full border border-emerald-300/20 animate-ping duration-[1800ms]" />
                  </>
                )}
              </div>

              {/* Status and names */}
              <div className="mt-6 space-y-1.5">
                <h4 className="text-xl font-black text-slate-800">Sophia</h4>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">AI Interview Lead</p>
                
                <div className="pt-3">
                  {isThinking ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 text-xs font-black">
                      <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                    </span>
                  ) : isSpeaking ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 text-xs font-black">
                      <Activity className="w-3 h-3 animate-pulse" /> Speaking...
                    </span>
                  ) : isListening ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-black">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" /> Listening...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-black">
                      Idle
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Prompt Helper Bar */}
            <div className="w-full bg-white/40 border border-white/60 p-4 rounded-2xl text-xs text-slate-500 leading-relaxed font-semibold">
              {isThinking ? (
                "Sophia is processing your response and formulating expert follow-up questions."
              ) : isSpeaking ? (
                "Listen closely to the question. You can use the replay button in the log if you miss anything."
              ) : isListening ? (
                micActive ? "Microphone active! Speak clearly to provide your response." : "Type your answer in the Response box on the right."
              ) : (
                "Awaiting next session state instruction."
              )}
            </div>
          </div>
        </div>

        {/* Right Hand Column: Live Chat feed and logs */}
        <div className="lg:col-span-7 flex flex-col h-[500px] lg:h-full lg:overflow-hidden">
          <div className="glass-card rounded-3xl p-5 border border-white/60 flex-1 flex flex-col bg-white/30 h-full overflow-hidden">
            
            {/* Scrollable messages Feed */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
              
              {messages.length === 0 && isThinking && (
                <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 mt-20">
                  <Brain className="w-10 h-10 text-indigo-500 animate-bounce mb-3" />
                  <h4 className="font-bold text-slate-700">Connecting to Live AI Pipeline...</h4>
                  <p className="text-xs text-slate-400 font-semibold mt-1">Sophia is reviewing your profile metadata to craft the first prompt.</p>
                </div>
              )}

              {messages.map((msg, idx) => (
                <div key={msg._id} className="space-y-3">
                  
                  {/* Sophia's question */}
                  <div className="flex items-start gap-2.5 max-w-[85%]">
                    <div className="p-2 rounded-lg bg-indigo-600 text-white shrink-0 mt-1">
                      <Brain className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-indigo-600/90 text-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-indigo-700/10">
                      <p className="text-[10px] font-black uppercase tracking-wider text-indigo-200 mb-0.5 leading-none">Sophia</p>
                      <p className="text-sm font-semibold leading-relaxed">{msg.question}</p>
                      
                      {/* Replay voice button */}
                      <button 
                        onClick={() => handleReplayQuestion(msg.question)}
                        className="mt-2 text-[10px] font-bold text-indigo-100 hover:text-white flex items-center gap-1 bg-white/10 px-2 py-1 rounded-md transition-colors"
                      >
                        <Volume2 className="w-3 h-3" /> Replay Audio
                      </button>
                    </div>
                  </div>

                  {/* User's response */}
                  {msg.answer && (
                    <div className="flex items-start gap-2.5 max-w-[85%] ml-auto justify-end">
                      <div className="bg-white/80 border border-slate-200/60 text-slate-700 rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm text-right">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-0.5 leading-none">You</p>
                        <p className="text-sm font-semibold leading-relaxed">{msg.answer}</p>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-300 text-slate-600 shrink-0 mt-1">
                        <Mic className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  )}

                  {/* Instant Feedback indicator (if answer exists and was processed) */}
                  {msg.answer && (
                    <div className="max-w-[80%] mx-auto py-1">
                      {msg.feedback ? (
                        <div className="p-3 bg-emerald-500/15 border border-emerald-500/25 rounded-2xl text-xs text-slate-600 flex items-start gap-2 animate-in fade-in duration-300">
                          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div className="font-semibold">
                            <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest block mb-0.5">Instant Metric Feedback</span>
                            <span className="leading-relaxed">{msg.feedback}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-600 px-3 py-1 bg-amber-500/5 border border-amber-500/10 rounded-full w-fit mx-auto">
                          <Loader2 className="w-3 h-3 animate-spin" /> Processing Performance Metrics...
                        </div>
                      )}
                    </div>
                  )}

                </div>
              ))}

              {/* AI Thinking Placeholder */}
              {isThinking && messages.length > 0 && (
                <div className="flex items-start gap-2.5 max-w-[85%] animate-pulse">
                  <div className="p-2 rounded-lg bg-slate-200 text-slate-400 shrink-0">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  </div>
                  <div className="bg-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 border border-slate-200/80">
                    <div className="flex gap-1 py-1 px-1.5 items-center">
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce duration-500" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce duration-500" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce duration-500" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar Section */}
            <form onSubmit={handleSendAnswer} className="mt-4 pt-3 border-t border-slate-200/50 flex gap-3 items-center relative z-10">
              
              {/* Mic transcription button */}
              <button
                type="button"
                onClick={toggleMic}
                disabled={!isListening}
                className={`p-3.5 rounded-xl border transition-all duration-300 ${
                  micActive 
                    ? "bg-rose-500 border-rose-600 text-white hover:bg-rose-600 animate-pulse shadow-md shadow-rose-200" 
                    : isListening 
                    ? "bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100" 
                    : "bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed"
                }`}
                title={micActive ? "Stop Voice Transcription" : "Start Voice Transcription"}
              >
                {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {/* Text Area Input */}
              <input
                type="text"
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  inputTextRef.current = e.target.value;
                }}
                disabled={!isListening || isThinking}
                placeholder={
                  !isListening 
                    ? "Sophia is thinking..." 
                    : micActive 
                    ? "Microphone is listening... speak clearly." 
                    : "Type your answer here..."
                }
                className="flex-1 px-4 py-3.5 rounded-xl text-slate-800 placeholder-slate-400 outline-none text-sm font-semibold glass-input focus:glass-input-focus disabled:opacity-60 disabled:cursor-not-allowed"
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={!isListening || isThinking || !inputText.trim()}
                className="p-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-100 transition-all active:scale-[0.95] disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Send className="w-4 h-4 fill-white" />
              </button>

            </form>
          </div>
        </div>

      </div>

    </div>
  );
}
