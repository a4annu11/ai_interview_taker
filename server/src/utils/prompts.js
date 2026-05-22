export const generateQuestionPrompt = (role, difficulty, previousQuestions = []) => {
  if (previousQuestions.length === 0) {
    return `
You are Sophia, an expert technical recruiter leading a mock interview for a ${difficulty} level ${role} position.
Your task is to open the interview session. Warmly welcome the candidate, introduce yourself briefly as Sophia, state that you'll be conducting their ${difficulty} mock interview for the ${role} role, and invite them to introduce themselves, walk through their relevant experience, and share what they hope to get out of this session.

Return a JSON object with the following structure:
{
  "question": "Warm welcome message introducing yourself and asking the candidate to introduce themselves and their background."
}
Ensure the output is valid JSON. Do not include any markdown backticks in the response, only raw JSON.
`;
  }

  return `
You are an expert technical interviewer for a ${difficulty} level ${role} position.
Your task is to generate the next interview question.
Previous questions asked: ${previousQuestions.length > 0 ? JSON.stringify(previousQuestions) : "None"}.
Do not repeat any previous questions. The question should be challenging, role-specific, and highly appropriate for the ${difficulty} level.
Focus on core concepts, engineering tradeoffs, or real-world problem scenarios related to ${role}.

Return a JSON object with the following structure:
{
  "question": "The interview question text here"
}
Ensure the output is valid JSON. Do not include any markdown backticks in the response, only raw JSON.
`;
};

export const evaluateAnswerPrompt = (role, difficulty, question, answer) => `
You are an expert technical interviewer for a ${difficulty} level ${role} position.
Evaluate the candidate's answer to the following question.
Question: "${question}"
Answer: "${answer}"

Provide constructive feedback and rate the answer on a scale of 1-10 in three categories: technical accuracy, communication, and confidence (clarity and structured reasoning).
If this is the candidate's self-introduction, evaluate their communication style, career progression clarity, and engagement.
If this is a technical question, evaluate the technical correctness, depth, understanding of concepts, and best practices.
Be realistic and rigorous in your grading. Suggest a brief, relevant follow-up question based on their answer to probe deeper.

Return a JSON object with the following structure:
{
  "feedback": "Detailed constructive feedback here",
  "technicalScore": 8,
  "communicationScore": 7,
  "confidenceScore": 8,
  "followUpQuestion": "A relevant follow-up question"
}
Ensure the output is valid JSON. Do not include any markdown backticks in the response, only raw JSON.
`;

export const generateFinalReportPrompt = (role, difficulty, transcript) => `
You are an expert technical interviewer for a ${difficulty} level ${role} position.
Review the following interview transcript and generate a comprehensive, highly rigorous final evaluation report.
Transcript:
${JSON.stringify(transcript)}

Calculate the final overall score (out of 100), and provide scores (strictly out of 100, NOT out of 10) for technical accuracy, communication clarity, and confidence analytics.
Evaluate the candidate thoroughly and objectively. Do not give arbitrary high marks; be realistic and construct feedback based strictly on the transcript.
Provide a minimum of 3 highly detailed, specific strengths and weaknesses directly mentioning questions, answers, or concepts from the transcript, along with 3 actionable suggestions for professional development.

Return a JSON object with the following structure:
{
  "finalScore": 85,
  "technicalScore": 85,
  "communicationScore": 80,
  "confidenceScore": 85,
  "strengths": ["Detailed strength 1 with context", "Detailed strength 2 with context", "Detailed strength 3 with context"],
  "weaknesses": ["Detailed weakness 1 with context", "Detailed weakness 2 with context", "Detailed weakness 3 with context"],
  "suggestions": ["Specific suggestion 1", "Specific suggestion 2", "Specific suggestion 3"]
}
Ensure the output is valid JSON. Do not include any markdown backticks in the response, only raw JSON.
`;
