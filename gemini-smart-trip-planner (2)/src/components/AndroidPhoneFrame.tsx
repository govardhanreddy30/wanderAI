import React, { useState } from 'react';
import { Wifi, Battery, Signal, RotateCw, Smartphone, Compass, Bot, MapPin, Sparkles, UserCheck, User, Ticket, QrCode, Terminal, ExternalLink, X, Laptop, Cable } from 'lucide-react';

interface AndroidPhoneFrameProps {
  children: React.ReactNode;
  isLandscape?: boolean;
  onToggleOrientation?: () => void;
  currentUserEmail?: string;
  activeScreen?: 'planner' | 'tickets' | 'chat' | 'maps' | 'login';
  onScreenChange?: (screen: 'planner' | 'tickets' | 'chat' | 'maps' | 'login') => void;
}

export const AndroidPhoneFrame: React.FC<AndroidPhoneFrameProps> = ({
  children,
  isLandscape = false,
  onToggleOrientation,
  currentUserEmail = "govardhanreddy242@gmail.com",
  activeScreen = 'planner',
  onScreenChange
}) => {
  const [showDebugModal, setShowDebugModal] = useState(false);
  const currentAppUrl = window.location.href;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(currentAppUrl)}`;

  return (
    <div className="flex flex-col items-center">
      {/* Top Controls: Rotation, Device Header & Debug Guide */}
      <div className="w-full max-w-[780px] flex items-center justify-between mb-3 px-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-emerald-600" />
          <span className="font-semibold text-slate-700">Pixel 8 Pro Android Frame (API 34)</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDebugModal(true)}
            className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md font-semibold text-xs shadow-xs transition-colors cursor-pointer"
            title="Open Mobile Debugging Guide & QR Code"
          >
            <QrCode className="w-3.5 h-3.5 text-indigo-600" />
            <span>Mobile Debug Guide</span>
          </button>

          {onToggleOrientation && (
            <button
              onClick={onToggleOrientation}
              className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-md text-slate-700 font-medium text-xs shadow-xs transition-colors cursor-pointer"
              title="Simulate Android Screen Rotation / Configuration Change"
            >
              <RotateCw className="w-3.5 h-3.5 text-indigo-600" />
              <span>Rotate {isLandscape ? "(Portrait)" : "(Landscape)"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Debugging Guide Modal */}
      {showDebugModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Mobile Debugging & Inspection Guide
                </h3>
              </div>
              <button
                onClick={() => setShowDebugModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Option A: Test on Physical Phone via QR Code */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-center flex flex-col items-center">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-indigo-600" />
                  1. Scan with Real Phone
                </span>
                <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                  <img
                    src={qrCodeUrl}
                    alt="Scan to open on mobile"
                    className="w-36 h-36 mx-auto object-contain"
                  />
                </div>
                <p className="text-[11px] text-slate-600 leading-tight">
                  Point your iPhone or Android camera at the QR code to test touches, camera, and responsive layout instantly.
                </p>
              </div>

              {/* Option B: Chrome Remote Debugging via USB */}
              <div className="space-y-2.5">
                <div className="p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-1">
                  <span className="font-bold text-indigo-950 flex items-center gap-1 text-[11px]">
                    <Cable className="w-3.5 h-3.5 text-indigo-600" />
                    2. USB Remote Debugging
                  </span>
                  <p className="text-[11px] text-indigo-900 leading-relaxed">
                    Connect your Android phone via USB with <strong>USB Debugging</strong> enabled.
                  </p>
                  <p className="text-[10px] text-indigo-700 font-mono bg-indigo-100/60 p-1 rounded">
                    Open in Chrome: chrome://inspect/#devices
                  </p>
                  <p className="text-[10px] text-indigo-800">
                    Click <strong>Inspect</strong> to view real-time Console logs, Network waterfall, and live screen mirroring.
                  </p>
                </div>

                {/* Option C: DevTools Emulation */}
                <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                  <span className="font-bold text-emerald-950 flex items-center gap-1 text-[11px]">
                    <Laptop className="w-3.5 h-3.5 text-emerald-600" />
                    3. Browser Device Emulation
                  </span>
                  <p className="text-[10px] text-emerald-900">
                    Press <kbd className="px-1 py-0.5 bg-white border border-emerald-300 rounded font-mono">F12</kbd> then <kbd className="px-1 py-0.5 bg-white border border-emerald-300 rounded font-mono">Ctrl+Shift+M</kbd> (Mac: <kbd className="px-1 py-0.5 bg-white border border-emerald-300 rounded font-mono">Cmd+Opt+I</kbd>).
                  </p>
                  <p className="text-[10px] text-emerald-800">
                    Select <strong>Pixel 7 / iPhone 14 Pro</strong>, throttle network, and inspect mobile touch events.
                  </p>
                </div>
              </div>
            </div>

            {/* Option D: Native Android Studio & ADB */}
            <div className="p-3 bg-slate-900 text-slate-200 rounded-xl space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5 text-white font-sans font-bold">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  4. Native Android Studio / ADB Logcat Filter
                </span>
                <span>OkHttp & Logcat</span>
              </div>
              <p className="text-slate-400 font-sans text-[10px]">
                To debug the Java/Kotlin Android client in Android Studio:
              </p>
              <div className="bg-black/50 p-2 rounded border border-slate-800 text-emerald-300 space-y-0.5">
                <div>adb logcat -s "VoyagePlanner:V" "Retrofit:D"</div>
                <div>adb reverse tcp:3000 tcp:3000  # Forward localhost if using emulator</div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setShowDebugModal(false)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-xl font-bold cursor-pointer hover:bg-slate-800"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Android Device Bezel */}
      <div
        className={`relative bg-slate-900 rounded-[38px] p-3 shadow-2xl border-4 border-slate-800 transition-all duration-300 ${
          isLandscape ? "w-[780px] h-[520px]" : "w-[390px] h-[750px]"
        }`}
      >
        {/* Screen Bezel & Camera cutout */}
        <div className="w-full h-full bg-slate-50 rounded-[28px] overflow-hidden flex flex-col relative">
          {/* Android Status Bar */}
          <div className="bg-slate-900 text-white px-5 py-1.5 flex items-center justify-between text-[11px] font-medium tracking-tight select-none shrink-0 z-30">
            <span>10:45 AM</span>
            {/* Front Camera Dot */}
            <div className="w-3.5 h-3.5 bg-black rounded-full border border-slate-700 mx-auto -mr-6"></div>
            <div className="flex items-center gap-2">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <div className="flex items-center gap-0.5">
                <Battery className="w-3.5 h-3.5" />
                <span className="text-[10px]">98%</span>
              </div>
            </div>
          </div>

          {/* App Header (Preserving Existing App Context & Auth) */}
          <div className="bg-indigo-600 text-white px-4 py-2 flex items-center justify-between shadow-xs shrink-0 z-20">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center font-bold text-xs">
                ✈️
              </div>
              <div>
                <h1 className="font-bold text-sm tracking-tight leading-tight">
                  {activeScreen === 'tickets' ? 'Tickets & Bookings' : activeScreen === 'chat' ? 'Gemini Concierge' : activeScreen === 'maps' ? 'Maps Grounding' : activeScreen === 'login' ? 'Account & Login' : 'AI Trip Planner'}
                </h1>
                <button
                  onClick={() => onScreenChange && onScreenChange('login')}
                  className="text-[10px] text-indigo-100 hover:text-white underline truncate max-w-[150px] text-left block cursor-pointer"
                  title="Click to view Account / Switch User"
                >
                  {currentUserEmail ? `Logged in: ${currentUserEmail.split("@")[0]}` : 'Sign In / Account'}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onScreenChange && onScreenChange('tickets')}
                className="px-2 py-0.5 text-[10px] bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-300/30 rounded-full font-bold flex items-center gap-1 cursor-pointer transition-colors"
                title="Book Real-Life Tickets"
              >
                <Ticket className="w-2.5 h-2.5" />
                <span>Bookings</span>
              </button>
              <button
                onClick={() => onScreenChange && onScreenChange('login')}
                className="px-2 py-0.5 text-[10px] bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 border border-emerald-400/30 rounded-full font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                title="Manage Account"
              >
                <UserCheck className="w-2.5 h-2.5" />
                <span>Account</span>
              </button>
            </div>
          </div>

          {/* Android App Content Area */}
          <div className="flex-1 overflow-y-auto bg-slate-50 relative">
            {children}
          </div>

          {/* Android In-App Bottom Navigation Bar */}
          {onScreenChange && (
            <div className="bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shrink-0 z-20 shadow-xs">
              <button
                onClick={() => onScreenChange('planner')}
                className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl transition-all cursor-pointer ${
                  activeScreen === 'planner'
                    ? 'text-indigo-600 font-bold bg-indigo-50/70'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Compass className="w-4 h-4" />
                <span className="text-[10px]">Planner</span>
              </button>

              <button
                onClick={() => onScreenChange('tickets')}
                className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl transition-all cursor-pointer ${
                  activeScreen === 'tickets'
                    ? 'text-amber-600 font-bold bg-amber-50/70'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Ticket className="w-4 h-4" />
                <span className="text-[10px]">Tickets</span>
              </button>

              <button
                onClick={() => onScreenChange('chat')}
                className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl transition-all cursor-pointer ${
                  activeScreen === 'chat'
                    ? 'text-indigo-600 font-bold bg-indigo-50/70'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Bot className="w-4 h-4" />
                  <Sparkles className="w-2 h-2 text-amber-500 absolute -top-1 -right-1" />
                </div>
                <span className="text-[10px]">Chat</span>
              </button>

              <button
                onClick={() => onScreenChange('maps')}
                className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl transition-all cursor-pointer ${
                  activeScreen === 'maps'
                    ? 'text-blue-600 font-bold bg-blue-50/70'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <MapPin className="w-4 h-4" />
                <span className="text-[10px]">Maps</span>
              </button>

              <button
                onClick={() => onScreenChange('login')}
                className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl transition-all cursor-pointer ${
                  activeScreen === 'login'
                    ? 'text-indigo-600 font-bold bg-indigo-50/70'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <User className="w-4 h-4" />
                <span className="text-[10px]">Account</span>
              </button>
            </div>
          )}

          {/* Android 3-Button Navigation Bar */}
          <div className="bg-slate-900 py-1.5 px-12 flex items-center justify-around shrink-0 select-none z-30">
            <div className="w-3.5 h-3.5 border-l-2 border-b-2 border-slate-400 -rotate-45"></div>
            <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-400"></div>
            <div className="w-3.5 h-3.5 border-2 border-slate-400 rounded-xs"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

