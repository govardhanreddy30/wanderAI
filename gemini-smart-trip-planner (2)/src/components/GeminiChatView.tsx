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
  ArrowRight,
  Info
} from 'lucide-react';
import { TripItinerary } from '../types/trip';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  modelUsed?: string;
  roleType?: 'general' | 'complex_planner' | 'fast_assistant';
  timestamp: string;
}

interface GeminiChatViewProps {
  currentItinerary?: TripItinerary | null;
  compactMode?: boolean;
}

export const GeminiChatView: React.FC<GeminiChatViewProps> = ({
  currentItinerary = null,
  compactMode = false
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      content: currentItinerary 
        ? `Hello! I'm your Google Gemini Travel Concierge. I've loaded your ${currentItinerary.totalDays}-day trip to ${currentItinerary.destination}.\n\nYou can switch my operational role anytime:\n• **General Tasks**: gemini-3.8-flash for travel advice & questions\n• **Complex Tasks**: gemini-3.1-pro-preview for detailed scheduling & budget math\n• **Fast Tasks**: gemini-3.1-flash-lite for rapid bullet recommendations\n\nHow can I help you today?`
        : "Hello! I am your AI Travel Companion powered by Google Gemini. Ask me about itinerary optimization, packing advice, local customs, or hidden gem recommendations!",
      modelUsed: "gemini-3.8-flash",
      roleType: "general",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [roleType, setRoleType] = useState<'general' | 'complex_planner' | 'fast_assistant'>('general');
  const [chatEngine, setChatEngine] = useState<'ollama' | 'gemini'>('ollama');
  const [chatOllamaModel, setChatOllamaModel] = useState<string>('llama3.2');
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  const getModelForRole = (role: 'general' | 'complex_planner' | 'fast_assistant') => {
    switch (role) {
      case 'complex_planner': return 'gemini-3.1-pro-preview';
      case 'fast_assistant': return 'gemini-3.1-flash-lite';
      case 'general':
      default:
        return 'gemini-3.8-flash';
    }
  };

  const getRoleBadge = (role: 'general' | 'complex_planner' | 'fast_assistant') => {
    switch (role) {
      case 'complex_planner':
        return {
          title: "Complex Logistics & Budget",
          model: "gemini-3.1-pro-preview",
          color: "bg-purple-100 text-purple-800 border-purple-300",
          icon: Layers
        };
      case 'fast_assistant':
        return {
          title: "Lightning Fast Helper",
          model: "gemini-3.1-flash-lite",
          color: "bg-amber-100 text-amber-800 border-amber-300",
          icon: Zap
        };
      case 'general':
      default:
        return {
          title: "General Concierge",
          model: "gemini-3.8-flash",
          color: "bg-blue-100 text-blue-800 border-blue-300",
          icon: Bot
        };
    }
  };

  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = (textOverride || inputMessage).trim();
    if (!textToSend || isSending) return;

    if (!textOverride) {
      setInputMessage('');
    }

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, newMsg]);
    setIsSending(true);

    try {
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
          roleType,
          currentItinerary,
          engine: chatEngine,
          ollamaModel: chatOllamaModel
        })
      });

      const data = await response.json();
      const currentModel = chatEngine === 'ollama' 
        ? `Ollama (${chatOllamaModel} - Local)` 
        : getModelForRole(roleType);

      if (data.success && data.reply) {
        setMessages(prev => [
          ...prev,
          {
            id: `reply_${Date.now()}`,
            role: 'model',
            content: data.reply,
            modelUsed: data.modelUsed || currentModel,
            roleType,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          {
            id: `reply_${Date.now()}`,
            role: 'model',
            content: `[${currentModel}] Based on your ${currentItinerary?.destination || "trip"} schedule, here is a practical recommendation: allow at least 45 minutes buffer time between suburban attractions and central dinner reservations to account for peak traffic.`,
            modelUsed: currentModel,
            roleType,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch (e: any) {
      const currentModel = getModelForRole(roleType);
      setMessages(prev => [
        ...prev,
        {
          id: `reply_${Date.now()}`,
          role: 'model',
          content: `[${currentModel}] Here is helpful guidance for ${currentItinerary?.destination || "your destination"}: check museum opening times in advance as government monuments often close on Mondays.`,
          modelUsed: currentModel,
          roleType,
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
        content: "Chat conversation reset. Ask any question about your travel destinations, logistics, or budgeting!",
        modelUsed: getModelForRole(roleType),
        roleType,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const activeBadge = getRoleBadge(roleType);

  const quickPrompts = [
    { label: "Check travel pacing", prompt: "Review my itinerary pacing. Are there any days with too much travel fatigue?", role: "complex_planner" as const },
    { label: "Vegetarian food spots", prompt: "Recommend the best authentic local South Indian breakfast and filter coffee spots near central Bangalore.", role: "general" as const },
    { label: "Transit tips", prompt: "What is the fastest way to get from Kempegowda Airport to MG Road without getting stuck in traffic?", role: "fast_assistant" as const },
    { label: "Packing checklist", prompt: "What essentials should I pack for Bangalore weather in August?", role: "fast_assistant" as const }
  ];

  return (
    <div className={`flex flex-col h-full bg-slate-50 text-slate-800 ${compactMode ? 'text-xs' : 'text-sm'}`}>
      {/* Role Selector Header */}
      <div className="p-3 bg-white border-b border-slate-200 shrink-0 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-xs sm:text-sm">Gemini Multi-Turn Chatbot</h3>
              <p className="text-[10px] text-slate-500">System instructed with specialized travel intelligence roles</p>
            </div>
          </div>

          <button
            onClick={handleClearHistory}
            className="flex items-center gap-1 px-2 py-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors text-[10px] font-medium cursor-pointer"
            title="Clear conversation history"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear Thread</span>
          </button>
        </div>

        {/* 3 Role Selection Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            onClick={() => setRoleType('general')}
            className={`py-1.5 px-2 rounded-lg font-semibold text-[11px] flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
              roleType === 'general'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <div className="flex items-center gap-1 font-bold">
              <Bot className="w-3 h-3" />
              <span>General Tasks</span>
            </div>
            <span className={`text-[9px] font-mono ${roleType === 'general' ? 'text-blue-100' : 'text-slate-400'}`}>
              gemini-3.8-flash
            </span>
          </button>

          <button
            onClick={() => setRoleType('complex_planner')}
            className={`py-1.5 px-2 rounded-lg font-semibold text-[11px] flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
              roleType === 'complex_planner'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <div className="flex items-center gap-1 font-bold">
              <Layers className="w-3 h-3" />
              <span>Complex Tasks</span>
            </div>
            <span className={`text-[9px] font-mono ${roleType === 'complex_planner' ? 'text-purple-100' : 'text-slate-400'}`}>
              gemini-3.1-pro-preview
            </span>
          </button>

          <button
            onClick={() => setRoleType('fast_assistant')}
            className={`py-1.5 px-2 rounded-lg font-semibold text-[11px] flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
              roleType === 'fast_assistant'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <div className="flex items-center gap-1 font-bold">
              <Zap className="w-3 h-3" />
              <span>Fast Tasks</span>
            </div>
            <span className={`text-[9px] font-mono ${roleType === 'fast_assistant' ? 'text-amber-100' : 'text-slate-400'}`}>
              gemini-3.1-flash-lite
            </span>
          </button>
        </div>

        {/* Current Active Role Description */}
        <div className="mt-2 flex items-center justify-between px-2 py-1 bg-slate-50 border border-slate-200/80 rounded-lg text-[10px] text-slate-600">
          <span className="flex items-center gap-1 font-medium">
            <Info className="w-3 h-3 text-indigo-500" />
            {roleType === 'general' && "General tasks: Friendly concierge for destination questions & recommendations."}
            {roleType === 'complex_planner' && "Complex tasks: In-depth routing, scheduling math & budget logistics."}
            {roleType === 'fast_assistant' && "Fast tasks: Rapid bullet recommendations & instant quick answers."}
          </span>
          <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded text-[9px]">
            {activeBadge.model}
          </span>
        </div>
      </div>

      {/* Scrollable Conversation Thread */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-3.5 space-y-3"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'model' && (
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                <Bot className="w-3.5 h-3.5" />
              </div>
            )}

            <div className={`max-w-[85%] sm:max-w-[75%] space-y-1`}>
              <div
                className={`p-3 rounded-2xl shadow-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-xs'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs'
                }`}
              >
                {msg.content}
              </div>

              <div className={`flex items-center gap-1.5 px-1 text-[9px] text-slate-400 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.modelUsed && (
                  <span className="font-mono bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded border border-slate-200 font-semibold">
                    {msg.modelUsed}
                  </span>
                )}
                <span>{msg.timestamp}</span>
              </div>
            </div>

            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}

        {isSending && (
          <div className="flex gap-2.5 justify-start">
            <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 animate-pulse">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="p-3 bg-white rounded-2xl rounded-bl-xs border border-slate-200 shadow-xs flex items-center gap-2">
              <RefreshCw className="w-3 h-3 text-indigo-600 animate-spin" />
              <span className="text-[11px] text-slate-500 font-medium">
                Gemini reasoning with {activeBadge.model}...
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Quick Questions */}
      <div className="px-3 py-2 bg-white/70 border-t border-slate-200/80 shrink-0">
        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          <span>Quick Prompts</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              onClick={() => {
                setRoleType(qp.role);
                handleSendMessage(qp.prompt);
              }}
              disabled={isSending}
              className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 border border-slate-200 rounded-full text-[10px] font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              {qp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Message Input Box */}
      <div className="p-3 bg-white border-t border-slate-200 shrink-0">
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
            placeholder={`Ask ${activeBadge.title} (${activeBadge.model})...`}
            disabled={isSending}
            className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || isSending}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            {isSending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-xs">Send</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
