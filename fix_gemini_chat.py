import re

with open('src/components/GeminiChat.tsx', 'r') as f:
    content = f.read()

# I will replace the entire file with a new version that includes model switching.
new_content = """import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Trash2, Zap, Settings2 } from 'lucide-react';

type Role = 'user' | 'model';
interface Message {
  role: Role;
  parts: { text: string }[];
}

const MODELS = [
  { id: 'gemini-3.5-flash', label: 'Flash (General Tasks)', icon: Bot },
  { id: 'gemini-3.1-flash-lite', label: 'Flash Lite (Fast Tasks)', icon: Zap },
  { id: 'gemini-3.1-pro-preview', label: 'Pro (Complex Tasks)', icon: Settings2 },
];

export function GeminiChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      parts: [{ text: 'Hello! I am your Smart Energy Assistant. How can I help you today?' }]
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [showModelSelect, setShowModelSelect] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { role: 'user', parts: [{ text: input }] };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, parts: m.parts })),
          model: selectedModel,
          systemInstruction: "You are a helpful AI assistant specialized in energy consumption, prediction, and analytics. Give clear, concise, and professional responses."
        })
      });
      
      if (!response.ok) throw new Error('Failed to fetch response');
      const data = await response.json();
      
      setMessages([...newMessages, { role: 'model', parts: [{ text: data.text }] }]);
    } catch (error) {
      console.error(error);
      setMessages([...newMessages, { role: 'model', parts: [{ text: 'Sorry, I encountered an error while processing your request.' }] }]);
    } finally {
      setIsLoading(false);
    }
  };

  const currentModelData = MODELS.find(m => m.id === selectedModel);

  return (
    <div className="flex flex-col h-[600px] bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
      
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50 gap-2">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">AI Assistant</h3>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative">
            <button 
              onClick={() => setShowModelSelect(!showModelSelect)}
              className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 bg-zinc-200/50 dark:bg-zinc-800/50 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg text-zinc-700 dark:text-zinc-300 transition-colors"
            >
              {currentModelData?.icon && <currentModelData.icon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{currentModelData?.label}</span>
              <span className="sm:hidden">Model</span>
            </button>
            
            {showModelSelect && (
              <>
                <div 
                  className="fixed inset-0 z-10"
                  onClick={() => setShowModelSelect(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden z-20">
                  {MODELS.map(model => (
                    <button
                      key={model.id}
                      onClick={() => {
                        setSelectedModel(model.id);
                        setShowModelSelect(false);
                      }}
                      className={`w-full flex items-center gap-2 px-4 py-2.5 text-xs text-left transition-colors ${
                        selectedModel === model.id 
                          ? 'bg-zinc-100 dark:bg-zinc-800 font-semibold text-zinc-900 dark:text-zinc-100'
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <model.icon className="w-3.5 h-3.5" />
                      {model.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          
          <button
            onClick={() => setMessages([{ role: 'model', parts: [{ text: 'Hello! I am your Smart Energy Assistant. How can I help you today?' }] }])}
            className="p-1.5 text-zinc-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
            title="Clear Chat"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              msg.role === 'user' ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
            }`}>
              {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 ${
              msg.role === 'user' 
                 ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-tr-sm' 
                 : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-tl-sm'
            }`}>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.parts[0].text}</p>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex gap-3 flex-row">
            <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-zinc-100 dark:bg-zinc-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-zinc-50 dark:bg-zinc-950/50 border-t border-zinc-100 dark:border-zinc-800">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask using ${currentModelData?.label}...`}
            className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 p-2.5 rounded-xl hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
"""

with open('src/components/GeminiChat.tsx', 'w') as f:
    f.write(new_content)
