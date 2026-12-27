import React from 'react';
import { 
  Smartphone, 
  Layers, 
  Database, 
  Server, 
  Sparkles, 
  ShieldCheck, 
  ArrowDown, 
  Lock, 
  CheckCircle2,
  FileCheck2,
  Workflow
} from 'lucide-react';

export const ArchitectureView: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-5 text-xs text-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Workflow className="w-5 h-5 text-indigo-600" />
            Clean Architecture & Security Blueprint
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Decoupled, lifecycle-aware Android architecture keeping API keys 100% confidential
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-[10px] flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Zero Secret Exposure
          </span>
        </div>
      </div>

      {/* Visual Pipeline */}
      <div className="flex flex-col items-center space-y-2 max-w-xl mx-auto py-2">
        {/* Layer 1: Android UI */}
        <div className="w-full bg-indigo-50 border border-indigo-200 rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-indigo-950 text-xs">1. Android UI Layer</h3>
              <p className="text-[10px] text-indigo-800">
                <code>TripPlannerActivity.java</code> • Observes LiveData • Disables duplicate clicks
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 bg-indigo-200/70 text-indigo-900 font-bold rounded-md text-[10px]">
            View Layer
          </span>
        </div>

        <ArrowDown className="w-4 h-4 text-indigo-400" />

        {/* Layer 2: ViewModel */}
        <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-xs">2. Android ViewModel Layer</h3>
              <p className="text-[10px] text-slate-600">
                <code>TripPlannerViewModel.java</code> • Survives screen rotations • Debounces taps (1000ms)
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 bg-slate-200 text-slate-700 font-bold rounded-md text-[10px]">
            State Holder
          </span>
        </div>

        <ArrowDown className="w-4 h-4 text-slate-400" />

        {/* Layer 3: Repository */}
        <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-xs">3. Repository & Data Layer</h3>
              <p className="text-[10px] text-slate-600">
                <code>GeminiTripRepository.java</code> • Background Executor • Retrofit API Service
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold rounded-md text-[10px]">
            Repository
          </span>
        </div>

        <ArrowDown className="w-4 h-4 text-blue-400" />

        {/* Layer 4: Secure Backend Proxy */}
        <div className="w-full bg-emerald-50 border border-emerald-300 rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-emerald-950 text-xs">4. Secure Backend / Cloud Function</h3>
              <p className="text-[10px] text-emerald-800">
                <code>/api/itinerary/generate</code> • Holds <code>GEMINI_API_KEY</code> securely • Enforces strict day count
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 font-bold rounded-md text-[10px] flex items-center gap-1">
            <Lock className="w-3 h-3 text-emerald-700" /> Secret Boundary
          </span>
        </div>

        <ArrowDown className="w-4 h-4 text-emerald-400" />

        {/* Layer 5: Official Google Gemini 3.7 Flash */}
        <div className="w-full bg-purple-50 border border-purple-200 rounded-2xl p-3.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-purple-950 text-xs">5. Google Gemini 3.7 Flash API</h3>
              <p className="text-[10px] text-purple-800">
                Structured <code>responseSchema</code> JSON • Conflict-free fixed bookings • Grounded real data
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 bg-purple-200 text-purple-900 font-bold rounded-md text-[10px]">
            AI Engine
          </span>
        </div>
      </div>

      {/* Security Best Practices Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2">
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
          <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            No API Keys in APK
          </span>
          <p className="text-[10px] text-slate-500 leading-tight">
            Decompiling APK will never reveal Gemini secrets since all AI reasoning is proxied via backend.
          </p>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
          <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Existing Auth Retained
          </span>
          <p className="text-[10px] text-slate-500 leading-tight">
            FirebaseAuth session tokens attach to HTTP Authorization headers seamlessly.
          </p>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
          <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Zero Main-Thread Network
          </span>
          <p className="text-[10px] text-slate-500 leading-tight">
            All HTTP execution runs on dedicated background ExecutorService, preventing Android ANR crashes.
          </p>
        </div>
      </div>
    </div>
  );
};
