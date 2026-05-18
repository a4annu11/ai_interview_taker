import { Interview } from "../models/Interview.js";
import { InterviewMessage } from "../models/InterviewMessage.js";
import { generateNextQuestion, evaluateAnswer, generateFinalReport } from "../services/gemini.service.js";
import { logger } from "../utils/logger.js";

export const setupInterviewSockets = (io) => {
  io.on("connection", (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // Join Interview Room
    socket.on("join_interview", async ({ interviewId }) => {
      socket.join(interviewId);
      logger.info(`Socket ${socket.id} joined interview ${interviewId}`);
    });

    // Start Interview Flow
    socket.on("start_interview", async ({ interviewId }) => {
      try {
        const interview = await Interview.findById(interviewId);
        if (!interview) return socket.emit("error", { message: "Interview not found" });

        io.to(interviewId).emit("ai_speaking", { isSpeaking: true });

        // Generate first question
        const generated = await generateNextQuestion(interview.role, interview.difficulty, []);
        
        const message = await InterviewMessage.create({
          interviewId,
          question: generated.question,
        });

        io.to(interviewId).emit("question_generated", { question: message.question, messageId: message._id });
        io.to(interviewId).emit("ai_speaking", { isSpeaking: false });
        io.to(interviewId).emit("ai_listening", { isListening: true });
      } catch (error) {
        logger.error(error);
        socket.emit("error", { message: "Failed to start interview flow" });
      }
    });

    // User Answered
    socket.on("user_answer", async ({ interviewId, messageId, answer }) => {
      try {
        io.to(interviewId).emit("ai_listening", { isListening: false });
        io.to(interviewId).emit("ai_speaking", { isSpeaking: true });

        const message = await InterviewMessage.findById(messageId);
        const interview = await Interview.findById(interviewId);
        
        if (!message || !interview) return;

        // Evaluate answer
        const evaluation = await evaluateAnswer(interview.role, interview.difficulty, message.question, answer);
        
        // Update message
        message.answer = answer;
        message.feedback = evaluation.feedback;
        message.score = (evaluation.technicalScore + evaluation.communicationScore) / 2;
        message.followUpQuestion = evaluation.followUpQuestion;
        await message.save();

        io.to(interviewId).emit("answer_feedback", { feedback: evaluation.feedback, score: message.score });

        // Ask follow up or next question
        let nextQuestion = evaluation.followUpQuestion;
        
        if (!nextQuestion) {
          // get previous questions
          const previousMessages = await InterviewMessage.find({ interviewId }).select("question");
          const previousQuestions = previousMessages.map(m => m.question);
          
          const generated = await generateNextQuestion(interview.role, interview.difficulty, previousQuestions);
          nextQuestion = generated.question;
        }

        const nextMessage = await InterviewMessage.create({
          interviewId,
          question: nextQuestion
        });

        io.to(interviewId).emit("question_generated", { question: nextMessage.question, messageId: nextMessage._id });
        io.to(interviewId).emit("ai_speaking", { isSpeaking: false });
        io.to(interviewId).emit("ai_listening", { isListening: true });

      } catch (error) {
        logger.error(error);
        socket.emit("error", { message: "Failed to process answer" });
      }
    });

    // End Interview
    socket.on("end_interview", async ({ interviewId }) => {
      try {
        io.to(interviewId).emit("ai_speaking", { isSpeaking: true });

        const interview = await Interview.findById(interviewId);
        const messages = await InterviewMessage.find({ interviewId });

        const transcript = messages.map(m => ({
          question: m.question,
          answer: m.answer,
          score: m.score
        }));

        const report = await generateFinalReport(interview.role, interview.difficulty, transcript);

        interview.status = "completed";
        interview.finalScore = report.finalScore;
        interview.technicalScore = report.technicalScore;
        interview.communicationScore = report.communicationScore;
        interview.confidenceScore = report.confidenceScore;
        interview.strengths = report.strengths;
        interview.weaknesses = report.weaknesses;
        interview.suggestions = report.suggestions;
        await interview.save();

        io.to(interviewId).emit("interview_completed", { report });
        io.to(interviewId).emit("ai_speaking", { isSpeaking: false });

      } catch (error) {
        logger.error(error);
        socket.emit("error", { message: "Failed to end interview" });
      }
    });

    socket.on("disconnect", () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
};
