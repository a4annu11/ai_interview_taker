export const generateQuestionPrompt = (role, difficulty, previousQuestions = []) => `
You are an expert technical interviewer for a ${difficulty} level ${role} position.
Your task is to generate the next interview question.
Previous questions asked: ${previousQuestions.length > 0 ? JSON.stringify(previousQuestions) : "None"}.
Do not repeat any previous questions. The question should be challenging and appropriate for the level and role.

Return a JSON object with the following structure:
{
  "question": "The interview question text here"
}
Ensure the output is valid JSON.
`;

export const evaluateAnswerPrompt = (role, difficulty, question, answer) => `
You are an expert technical interviewer for a ${difficulty} level ${role} position.
Evaluate the candidate's answer to the following question.
Question: "${question}"
Answer: "${answer}"

Provide constructive feedback and rate the answer on a scale of 1-10 in three categories: technical accuracy, communication, and confidence (inferred from clarity and structure).
Also, suggest a brief follow-up question based on their answer to probe deeper if necessary.

Return a JSON object with the following structure:
{
  "feedback": "Detailed constructive feedback here",
  "technicalScore": 8,
  "communicationScore": 7,
  "confidenceScore": 8,
  "followUpQuestion": "A relevant follow-up question"
}
Ensure the output is valid JSON.
`;

export const generateFinalReportPrompt = (role, difficulty, transcript) => `
You are an expert technical interviewer for a ${difficulty} level ${role} position.
Review the following interview transcript and generate a final evaluation report.
Transcript:
${JSON.stringify(transcript)}

Calculate the final overall score (out of 100), and provide average scores (out of 10) for technical, communication, and confidence.
Identify key strengths, weaknesses, and provide actionable suggestions for improvement.

Return a JSON object with the following structure:
{
  "finalScore": 85,
  "technicalScore": 8.5,
  "communicationScore": 8.0,
  "confidenceScore": 8.5,
  "strengths": ["Strength 1", "Strength 2"],
  "weaknesses": ["Weakness 1", "Weakness 2"],
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}
Ensure the output is valid JSON.
`;
