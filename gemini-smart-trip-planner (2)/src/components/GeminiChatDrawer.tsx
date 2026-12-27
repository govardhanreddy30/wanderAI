import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Cpu, 
  Trash2, 
  Zap, 
  Layers, 
  User, 
  RefreshCw,
  MessageSquare,
  ShieldCheck,
  Compass,
  ArrowRight
} from 'lucide-react';
import { TripItinerary } from '../types/trip';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  modelUsed?: string;
  timestamp: string;
}

interface GeminiChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentItinerary: TripItinerary | null;
}

export const GeminiChatDrawer: React.FC<GeminiChatDrawerProps> = ({
  isOpen,
  onClose,
  currentItinerary
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      content: currentItinerary 
        ? `Hello! I see you're planning a ${currentItinerary.totalDays}-day trip to ${currentItinerary.destination}. You can switch roles between **General Assistant** (gemini-3.8-flash), **Complex Planner** (gemini-3.1-pro-preview), or **Fast Helper** (gemini-3.1-flash-lite). How can I assist with your journey?`
        : "Hello! I am your AI Travel Companion powered by Google Gemini. Ask me about itinerary optimization, packing advice, local customs, or hidden gem recommendations!",
      modelUsed: "gemini-3.8-flash",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [roleType, setRoleType] = useState<'general' | 'complex_planner' | 'fast_assistant'>('general');
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  if (!isOpen) return null;

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isSending) return;

    const userText = inputMessage.trim();
    setInputMessage('');

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, newMsg]);
    setIsSending(true);

    try {
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: messages.slice(-8), // Send recent conversation context
          roleType,
          currentItinerary
        })
      });

      const data = await response.json();
      if (data.success && data.reply) {
        setMessages(prev => [
          ...prev,
          {
            id: `reply_${Date.now()}`,
            role: 'model',
            content: data.reply,
            modelUsed: data.modelUsed || (roleType === 'complex_planner' ? 'gemini-3.1-pro-preview' : roleType === 'fast_assistant' ? 'gemini-3.1-flash-lite' : 'gemini-3.8-flash'),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'model',
            content: "Sorry, I encountered an issue retrieving an AI response. Please try again.",
            modelUsed: "gemini-3.8-flash",
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch (e: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'model',
          content: "Network error connecting to Gemini Chat API.",
          modelUsed: "gemini-3.8-flash",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: 'reset',
        role: 'model',
        content: "Chat history cleared. What else would you like to explore?",
        modelUsed: "gemini-3.8-flash",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-xs">
        {/* Header */}
        <div className="p-3.5 bg-gradient-to-r from-indigo-700 via-indigo-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">Gemini Multi-Turn Concierge</h3>
                <span className="px-1.5 py-0.2 bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 rounded text-[9px] font-mono">
                  Live History
                </span>
              </div>
              <p className="text-[10px] text-indigo-200">
                {currentItinerary ? `Context loaded: ${currentItinerary.destination} (${currentItinerary.totalDays} Days)` : "Travel Copilot & Planning Assistant"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleClearHistory}
              title="Clear Conversation"
              className="p-1.5 hover:bg-white/10 rounded-lg text-indigo-200 hover:text-white cursor-pointer transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-white font-bold text-[11px] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>

        {/* Role Selector Tabs (3 Models as requested) */}
        <div className="p-2 bg-slate-100 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-[10px]">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[9px] pl-1 shrink-0">Model:</span>
          
          <button
            onClick={() => setRoleType('general')}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
              roleType === 'general'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>General (gemini-3.8-flash)</span>
          </button>

          <button
            onClick={() => setRoleType('complex_planner')}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
              roleType === 'complex_planner'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
            title="Complex multi-leg logistics and budget math"
          >
            <Cpu className="w-3 h-3 text-purple-200" />
            <span>Complex (gemini-3.1-pro-preview)</span>
          </button>

          <button
            onClick={() => setRoleType('fast_assistant')}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
              roleType === 'fast_assistant'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
            title="Lightning fast quick replies"
          >
            <Zap className="w-3 h-3 text-amber-300" />
            <span>Fast (gemini-3.1-flash-lite)</span>
          </button>
        </div>

        {/* Scrollable Message Thread */}
        <div ref={scrollRef} className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50">
          {messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id}
                className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}

                <div className={`max-w-[85%] rounded-2xl p-3 shadow-xs space-y-1 ${
                  isUser 
                    ? 'bg-indigo-600 text-white rounded-tr-xs' 
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs'
                }`}>
                  <p className="whitespace-pre-wrap leading-relaxed text-[11px]">
                    {m.content}
                  </p>

                  <div className="flex items-center justify-between gap-3 text-[9px] pt-1 opacity-70">
                    {!isUser && m.modelUsed && (
                      <span className="font-mono text-[9px] text-indigo-600 font-semibold">
                        {m.modelUsed}
                      </span>
                    )}
                    <span className="ml-auto">{m.timestamp}</span>
                  </div>
                </div>

                {isUser && (
                  <div className="w-6 h-6 rounded-lg bg-slate-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-center gap-2 text-slate-500 text-[11px] p-2 bg-white rounded-xl border border-slate-200 max-w-[200px]">
              <RefreshCw className="w-3 h-3 animate-spin text-indigo-600" />
              <span>Gemini is thinking...</span>
            </div>
          )}
        </div>

        {/* Suggested Quick Inquiries */}
        <div className="px-3 py-1.5 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[10px] text-slate-600 no-scrollbar">
          <span className="font-bold text-slate-400 text-[9px]">Try:</span>
          <button
            onClick={() => setInputMessage("What are the best vegetarian breakfast spots near central district?")}
            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 rounded-md shrink-0 cursor-pointer"
          >
            Breakfast spots
          </button>
          <button
            onClick={() => setInputMessage("How should I budget ₹8,000 for 2 people over 3 days here?")}
            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 rounded-md shrink-0 cursor-pointer"
          >
            Budget breakdown
          </button>
          <button
            onClick={() => setInputMessage("What evening cultural activities can I attend on Day 2?")}
            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 rounded-md shrink-0 cursor-pointer"
          >
            Evening activities
          </button>
        </div>

        {/* Input Footer */}
        <div className="p-3 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={`Ask ${roleType === 'complex_planner' ? 'Complex Logistics Architect' : roleType === 'fast_assistant' ? 'Fast Helper' : 'General Travel Assistant'}...`}
              disabled={isSending}
              className="flex-1 px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 text-slate-900"
            />
            <button
              type="submit"
              disabled={isSending || !inputMessage.trim()}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl flex items-center gap-1 text-xs cursor-pointer shadow-xs transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
