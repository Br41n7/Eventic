
import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

const getAI = () => {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey) {
      throw new Error("Gemini API key is missing. Please configure it in the environment.");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
};

export const enhanceEventDetails = async (title: string, briefDesc: string) => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a professional event marketing expert. Enhance the following event.
      Title: ${title}
      Brief: ${briefDesc}
      
      Provide a detailed, compelling event description, a suggested price based on industry standards, and a list of 5 relevant tags.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            suggestedPrice: { type: Type.NUMBER },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["title", "description", "suggestedPrice", "tags"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("AI Error:", error);
    return null;
  }
};

export const searchEventsIntelligently = async (query: string, availableEvents: any[]) => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Search Query: "${query}"
      Available Events (simplified): ${JSON.stringify(availableEvents.map(e => ({ id: e.id, title: e.title, tags: e.tags })))}
      
      Analyze the user's intent. Return an array of Event IDs that best match the query's mood or topic.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchedIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["matchedIds"]
        }
      }
    });

    const result = JSON.parse(response.text);
    return result.matchedIds;
  } catch (error) {
    console.error("AI Search Error:", error);
    return null;
  }
};
