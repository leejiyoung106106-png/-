import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCompliment = async (score: number, maxScore: number): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `The user just finished a sorting game. They scored ${score} out of ${maxScore}. 
      Generate a short, cute, and encouraging compliment for them. Use emojis. 
      Keep it under 20 words. If the score is perfect, be very impressed.`,
    });
    return response.text || "Great job! 🌟";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "You did amazing! ✨";
  }
};