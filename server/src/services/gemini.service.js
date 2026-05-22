import { GoogleGenerativeAI as GenAI } from "@google/generative-ai";
import { generateQuestionPrompt, evaluateAnswerPrompt, generateFinalReportPrompt } from "../utils/prompts.js";
import { logger } from "../utils/logger.js";
import dotenv from "dotenv";

dotenv.config();
const genAI = new GenAI(process.env.GEMINI_API_KEY || "dummy_key_if_not_provided");

const getGeminiModel = () => {
  return genAI.getGenerativeModel({ model: "gemini-2.5-flash", generationConfig: { responseMimeType: "application/json" } });
};

export const generateNextQuestion = async (role, difficulty, previousQuestions) => {
  try {
    const model = getGeminiModel();
    const prompt = generateQuestionPrompt(role, difficulty, previousQuestions);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    return JSON.parse(text);
  } catch (error) {
    logger.error("Error in generateNextQuestion:", error);
    return { question: "Could you tell me more about your experience with this technology?" };
  }
};

export const evaluateAnswer = async (role, difficulty, question, answer) => {
  try {
    const model = getGeminiModel();
    const prompt = evaluateAnswerPrompt(role, difficulty, question, answer);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    return JSON.parse(text);
  } catch (error) {
    logger.error("Error in evaluateAnswer:", error);
    return {
      feedback: "We had trouble processing this evaluation, but please continue.",
      technicalScore: 50,
      communicationScore: 50,
      confidenceScore: 50,
      followUpQuestion: null
    };
  }
};

export const generateFinalReport = async (role, difficulty, transcript) => {
  try {
    const model = getGeminiModel();
    const prompt = generateFinalReportPrompt(role, difficulty, transcript);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    return JSON.parse(text);
  } catch (error) {
    logger.error("Error in generateFinalReport:", error);
    return {
      finalScore: 50,
      technicalScore: 50,
      communicationScore: 50,
      confidenceScore: 50,
      strengths: ["Attempted all questions"],
      weaknesses: ["Evaluation system error"],
      suggestions: ["Please try again later"]
    };
  }
};
