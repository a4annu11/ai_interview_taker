import { api } from "@/lib/apiClient";

export interface Interview {
  _id: string;
  userId: string;
  role: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  status: "in_progress" | "completed";
  finalScore?: number;
  technicalScore?: number;
  communicationScore?: number;
  confidenceScore?: number;
  strengths?: string[];
  weaknesses?: string[];
  suggestions?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface InterviewMessage {
  _id: string;
  interviewId: string;
  question: string;
  answer?: string;
  feedback?: string;
  score?: number;
  followUpQuestion?: string;
  createdAt: string;
}

export interface InterviewDetailsResponse {
  statusCode: number;
  data: {
    interview: Interview;
    messages: InterviewMessage[];
  };
  message: string;
  success: boolean;
}

export interface StartInterviewResponse {
  statusCode: number;
  data: {
    interview: Interview;
    creditsRemaining: number;
  };
  message: string;
  success: boolean;
}

export const interviewService = {
  /**
   * Starts a new mock interview session, deducting 1 credit from the user's account.
   */
  startInterview: async (role: string, difficulty: string): Promise<StartInterviewResponse> => {
    try {
      const response = await api.post("/interview/start", { role, difficulty });
      return response as StartInterviewResponse;
    } catch (error) {
      console.error("Failed to start interview:", error);
      throw error;
    }
  },

  /**
   * Fetches full details of a specific interview, including all conversation messages.
   */
  getInterviewDetails: async (id: string): Promise<InterviewDetailsResponse> => {
    try {
      const response = await api.get(`/interview/${id}`);
      return response as InterviewDetailsResponse;
    } catch (error) {
      console.error(`Failed to fetch interview details for ${id}:`, error);
      throw error;
    }
  },
};
