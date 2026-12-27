import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  ShieldCheck, 
  CreditCard, 
  Zap, 
  CheckCircle2, 
  Check, 
  Sparkles, 
  Globe2, 
  ArrowRight,
  Server,
  KeyRound
} from 'lucide-react';

interface PaymentProcessingLottieAnimationProps {
  amount: number;
  paymentMethod: 'card' | 'upi' | 'netbanking' | 'gpay';
  operatorName?: string;
  vehicleOrCode?: string;
  travelerCount?: number;
  onComplete?: () => void;
  compactMode?: boolean;
}

interface StepPhase {
  id: number;
  title: string;
  subtitle: string;
  icon: any;
}

export const PaymentProcessingLottieAnimation: React.FC<PaymentProcessingLottieAnimationProps> = ({
  amount,
  paymentMethod,
  operatorName = "Air India / VRL Express",
  vehicleOrCode = "AI-504",
  travelerCount = 2,
  onComplete,
  compactMode = false
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [progressPercent, setProgressPercent] = useState(12);

  const paymentMethodLabel = 
    paymentMethod === 'upi' ? 'NPCI UPI 2.0' :
    paymentMethod === 'card' ? 'Visa / RuPay 3D Secure' :
    paymentMethod === 'gpay' ? 'Google Pay Biometric' : 'NetBanking Gateway';

  const phases: StepPhase[] = [
    {
      id: 1,
      title: "Initiating 256-bit TLS Handshake",
      subtitle: `Securing connection to ${paymentMethodLabel}`,
      icon: Lock
    },
    {
      id: 2,
      title: "Tokenizing & Authorizing Funds",
      subtitle: `Holding ₹${amount.toLocaleString()} in escrow`,
      icon: KeyRound
    },
    {
      id: 3,
      title: "Reserving Inventory with Carrier",
      subtitle: `Allocating seats on ${operatorName} (${vehicleOrCode})`,
      icon: Server
    },
    {
      id: 4,
      title: "Minting Confirmed PNR & E-Ticket",
      subtitle: "Digital signature verification complete",
      icon: ShieldCheck
    }
  ];

  useEffect(() => {
    // Stage 1 -> Stage 2
    const timer1 = setTimeout(() => {
      setCurrentStepIndex(1);
      setProgressPercent(42);
    }, 700);

    // Stage 2 -> Stage 3
    const timer2 = setTimeout(() => {
      setCurrentStepIndex(2);
      setProgressPercent(75);
    }, 1400);

    // Stage 3 -> Stage 4
    const timer3 = setTimeout(() => {
      setCurrentStepIndex(3);
      setProgressPercent(96);
    }, 2100);

    // Complete
    const timer4 = setTimeout(() => {
      setProgressPercent(100);
      if (onComplete) {
        onComplete();
      }
    }, 2800);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [onComplete]);

  // SVG circular calculation
  const circleRadius = 58;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div className={`flex flex-col items-center justify-center text-center select-none ${compactMode ? 'p-3' : 'p-6'} space-y-5 animate-fadeIn`}>
      
      {/* LOTTIE-STYLE VECTOR ANIMATION CONTAINER */}
      <div className="relative w-52 h-52 flex items-center justify-center">
        {/* Ambient background glow */}
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 via-purple-500/20 to-emerald-400/20 rounded-full blur-2xl animate-pulse" />

        {/* Outer Expanding Radar Waves (Lottie Pulse Effect) */}
        <div className="absolute w-44 h-44 rounded-full border border-indigo-400/30 animate-ping [animation-duration:3s] pointer-events-none" />
        <div className="absolute w-36 h-36 rounded-full border border-emerald-400/30 animate-ping [animation-duration:2s] [animation-delay:500ms] pointer-events-none" />

        {/* SVG Animated Rotating Cosmic Rings & Circular Progress Ring */}
        <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 160 160">
          <defs>
            <linearGradient id="lottiePaymentGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>

            <linearGradient id="lottieOrbitGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.8" />
            </linearGradient>

            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background Track Circle */}
          <circle
            cx="80"
            cy="80"
            r={circleRadius}
            stroke="#e2e8f0"
            strokeWidth="6"
            fill="none"
            className="opacity-70"
          />

          {/* Outer Dashed Orbit (Spinning Clockwise) */}
          <circle
            cx="80"
            cy="80"
            r="72"
            stroke="url(#lottieOrbitGradient)"
            strokeWidth="1.5"
            strokeDasharray="6 8"
            fill="none"
            className="animate-spin [animation-duration:14s]"
          />

          {/* Inner Counter-spinning Dashed Ring */}
          <circle
            cx="80"
            cy="80"
            r="46"
            stroke="#818cf8"
            strokeWidth="1"
            strokeDasharray="4 6"
            fill="none"
            className="animate-spin [animation-duration:10s] [animation-direction:reverse] opacity-60"
          />

          {/* Dynamic Animated Progress Circle */}
          <circle
            cx="80"
            cy="80"
            r={circleRadius}
            stroke="url(#lottiePaymentGradient)"
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
            filter="url(#glow)"
            style={{
              strokeDasharray: circumference,
              strokeDashoffset: strokeDashoffset,
              transition: 'stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          />
        </svg>

        {/* Orbiting Satellite Particle 1: Rupee Sign */}
        <div 
          className="absolute w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-[10px] shadow-md animate-spin [animation-duration:8s]"
          style={{ transformOrigin: '80px 80px', top: '10px', left: '100px' }}
        >
          <span className="animate-spin [animation-duration:8s] [animation-direction:reverse]">₹</span>
        </div>

        {/* Orbiting Satellite Particle 2: Sparkle */}
        <div 
          className="absolute w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center shadow-md animate-spin [animation-duration:12s] [animation-direction:reverse]"
          style={{ transformOrigin: '70px 70px', bottom: '15px', right: '15px' }}
        >
          <Sparkles className="w-2.5 h-2.5 animate-spin [animation-duration:12s]" />
        </div>

        {/* Orbiting Satellite Particle 3: Key/Lock */}
        <div 
          className="absolute w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-md animate-spin [animation-duration:10s]"
          style={{ transformOrigin: '60px 60px', top: '35px', left: '15px' }}
        >
          <Lock className="w-2.5 h-2.5 animate-spin [animation-duration:10s] [animation-direction:reverse]" />
        </div>

        {/* CENTER CORE: Floating Smart Payment Card with Holographic Sheen */}
        <div className="relative z-10 w-28 h-20 rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-400/40 p-2.5 shadow-2xl flex flex-col justify-between overflow-hidden transform hover:scale-105 transition-all">
          {/* Holographic light sweep shimmer */}
          <div className="absolute -inset-full bg-gradient-to-r from-transparent via-white/20 to-transparent rotate-45 animate-[shimmer_2.5s_infinite]" />

          {/* Card Top Row: Chip & Contactless wave */}
          <div className="flex items-center justify-between z-10">
            <div className="w-4 h-3 rounded bg-amber-400/90 border border-amber-300/50 flex flex-col justify-around px-0.5 shadow-2xs">
              <div className="h-0.5 bg-amber-700/50 rounded-xs" />
              <div className="h-0.5 bg-amber-700/50 rounded-xs" />
            </div>
            <div className="flex items-center gap-0.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-[7px] font-mono text-emerald-300 font-bold uppercase tracking-wider">SECURE</span>
            </div>
          </div>

          {/* Card Center: Animated Shield & Processing Pulse */}
          <div className="flex items-center justify-center my-auto z-10">
            <div className="relative">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/30 border border-indigo-300/40 flex items-center justify-center text-white shadow-inner">
                {progressPercent >= 95 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-bounce" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-indigo-200 animate-pulse" />
                )}
              </div>
            </div>
          </div>

          {/* Card Bottom: Cardholder & Amount */}
          <div className="flex items-center justify-between z-10 text-[8px] font-mono text-slate-300">
            <span className="truncate max-w-[50px]">{operatorName.split(' ')[0]}</span>
            <span className="font-bold text-amber-300 font-mono">₹{amount.toLocaleString()}</span>
          </div>
        </div>

        {/* Percentage Badge Floating Under Center */}
        <div className="absolute -bottom-2 z-20 bg-slate-900 text-white px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black border border-slate-700 shadow-md flex items-center gap-1">
          <span className="text-emerald-400">{progressPercent}%</span>
        </div>
      </div>

      {/* TEXT HEADINGS & ACTIVE STATUS */}
      <div className="space-y-1">
        <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center justify-center gap-1.5">
          <span>Processing Payment</span>
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-100 text-indigo-800">
            {paymentMethodLabel}
          </span>
        </h3>
        <p className="text-[11px] text-slate-600 font-medium">
          Securing ₹{amount.toLocaleString()} for {travelerCount} traveler{travelerCount > 1 ? 's' : ''} on {operatorName}
        </p>
      </div>

      {/* DYNAMIC MULTI-STAGE STEPPER */}
      <div className="w-full max-w-sm bg-slate-50 border border-slate-200/80 rounded-2xl p-3 space-y-2.5 text-left shadow-2xs">
        {phases.map((phase, idx) => {
          const isDone = idx < currentStepIndex;
          const isCurrent = idx === currentStepIndex;
          const PhaseIcon = phase.icon;

          return (
            <div 
              key={phase.id}
              className={`flex items-start gap-2.5 transition-all duration-300 ${
                isCurrent 
                  ? 'opacity-100 scale-[1.01]' 
                  : isDone 
                  ? 'opacity-85' 
                  : 'opacity-40'
              }`}
            >
              {/* Step Icon / Status Badge */}
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                ) : isCurrent ? (
                  <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs animate-pulse ring-2 ring-indigo-300">
                    <div className="w-2 h-2 rounded-full bg-white animate-ping" />
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center text-[10px] font-bold">
                    {idx + 1}
                  </div>
                )}
              </div>

              {/* Step Description */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={`text-[11px] font-bold truncate ${isCurrent ? 'text-indigo-950 font-black' : isDone ? 'text-slate-800' : 'text-slate-500'}`}>
                    {phase.title}
                  </p>
                  {isCurrent && (
                    <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded animate-pulse">
                      In Progress...
                    </span>
                  )}
                  {isDone && (
                    <span className="text-[9px] font-bold text-emerald-600">
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 truncate">
                  {phase.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* PROGRESS BAR & SECURITY FOOTER */}
      <div className="w-full max-w-sm space-y-2">
        {/* Animated fluid progress bar */}
        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden shadow-inner">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Security badges */}
        <div className="flex items-center justify-between text-[10px] text-slate-500 px-1 pt-0.5">
          <span className="flex items-center gap-1 font-semibold text-slate-600">
            <Lock className="w-3 h-3 text-emerald-600" />
            <span>256-bit AES</span>
          </span>
          <span className="flex items-center gap-1 font-semibold text-slate-600">
            <ShieldCheck className="w-3 h-3 text-indigo-600" />
            <span>PCI-DSS Compliant</span>
          </span>
          <span className="flex items-center gap-1 font-semibold text-slate-600">
            <Zap className="w-3 h-3 text-amber-500" />
            <span>Instant PNR</span>
          </span>
        </div>
      </div>
    </div>
  );
};
