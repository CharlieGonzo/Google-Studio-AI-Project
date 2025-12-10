import { GoogleGenAI } from "@google/genai";

// Helper for safe environment variable access
const getEnv = (key: string) => {
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    // @ts-ignore
    return import.meta.env[key];
  }
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  return '';
};

const apiKey = getEnv('VITE_GEMINI_API_KEY') || getEnv('REACT_APP_API_KEY');

let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({apiKey});
} else {
  console.warn("Missing API_KEY. Gemini functionality will fail.");
}

/**
 * Sends a message to Gemini and returns the text response.
 * Uses the 2.5 Flash model for speed and efficiency.
 */
export const getGeminiResponse = async (prompt: string, history: string[] = []): Promise<string> => {
  if (!ai) {
    return "Configuration Error: Gemini API Key is missing. Please check your environment variables.";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        // Updated instruction to handle external data (like weather JSON) better
        systemInstruction: "You are an intelligent assistant. You may receive raw JSON data in the prompt (e.g. weather, news). Analyze this data and provide a human-readable, helpful, and sometimes witty response. Always format your output using Markdown.",
      }
    });

    if (response.text) {
      return response.text;
    }
    
    return "I'm sorry, I couldn't generate a response at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to communicate with Gemini.");
  }
};
