import re

with open('server.ts', 'r') as f:
    content = f.read()

# find app.post('/api/chat' ...)
chat_route = """app.post('/api/chat', async (req, res) => {
  try {
    const { messages, systemInstruction, model } = req.body;
    
    // Default to flash if no model provided
    const selectedModel = model || 'gemini-3.5-flash';
    
    const response = await ai.models.generateContent({
      model: selectedModel,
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
});"""

content = re.sub(r"app\.post\('/api/chat', async \(req, res\) => \{.*?\n\}\);", chat_route, content, flags=re.DOTALL)

with open('server.ts', 'w') as f:
    f.write(content)
