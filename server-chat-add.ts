import { GoogleGenAI } from '@google/genai';

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function handleChat(req: any, res: any) {
  try {
    const { messages, systemInstruction } = req.body;
    
    // Format for @google/genai SDK
    // The chat history format should match what generateContent or chats expect.
    // Given the skill we read earlier for gemini_api, we can just use generateContent with contents array.
    
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: messages,
      config: {
        systemInstruction: systemInstruction || "You are a helpful AI assistant specialized in energy consumption, prediction, and analytics.",
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message });
  }
}
