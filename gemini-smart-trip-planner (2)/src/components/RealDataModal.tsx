import React from 'react';
import { CloudSun, MapPin, Navigation, Star, X, CheckCircle } from 'lucide-react';
import { RealPlace, RealWeather, RealTravelTime } from '../types/trip';

interface RealDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  places: RealPlace[];
  weather: RealWeather[];
  travelTimes: RealTravelTime[];
}

export const RealDataModal: React.FC<RealDataModalProps> = ({
  isOpen,
  onClose,
  places,
  weather,
  travelTimes,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-xs">
        {/* Header */}
        <div className="p-4 bg-emerald-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CloudSun className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-sm">Verified Real Data Feed</h2>
              <p className="text-[10px] text-emerald-100">Live places, forecasts & verified travel estimates</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex-1 overflow-y-auto space-y-4">
          {/* Weather Section */}
          <div>
            <h3 className="font-bold text-slate-800 text-[11px] mb-2 flex items-center gap-1.5">
              <CloudSun className="w-3.5 h-3.5 text-emerald-600" />
              Verified Weather Forecast
            </h3>
            <div className="space-y-1.5">
              {weather.map((w, i) => (
                <div key={i} className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-emerald-950 text-[11px]">{w.date}</span>
                    <p className="text-[10px] text-emerald-800">{w.condition} • {w.temperature}</p>
                    <p className="text-[10px] text-emerald-700 italic mt-0.5">{w.advice}</p>
                  </div>
                  <span className="px-1.5 py-0.5 bg-emerald-200/60 text-emerald-900 font-bold rounded-md text-[9px]">
                    Verified
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Verified Places */}
          <div>
            <h3 className="font-bold text-slate-800 text-[11px] mb-2 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-indigo-600" />
              Real Places & Venues Feed ({places.length})
            </h3>
            <div className="space-y-1.5">
              {places.map((p) => (
                <div key={p.id} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-[11px]">{p.name}</span>
                    <span className="flex items-center gap-0.5 text-amber-600 font-bold text-[10px]">
                      <Star className="w-3 h-3 fill-amber-400" /> {p.rating}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span>{p.category} • {p.address}</span>
                    <span>{p.durationMinutes} mins</span>
                  </div>
                  <div className="text-[10px] text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-100">
                    Hours: {p.openingHours}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Transit Estimates */}
          <div>
            <h3 className="font-bold text-slate-800 text-[11px] mb-2 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-blue-600" />
              Real Travel Times Feed
            </h3>
            <div className="space-y-1.5">
              {travelTimes.map((t, i) => (
                <div key={i} className="bg-blue-50/60 border border-blue-200 rounded-xl p-2 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-blue-950 text-[10px]">{t.from} → {t.to}</span>
                    <p className="text-[9px] text-blue-800">{t.mode}</p>
                  </div>
                  <span className="px-2 py-0.5 bg-blue-200/70 text-blue-900 font-bold rounded-full text-[10px]">
                    ~{t.durationMinutes}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg cursor-pointer"
          >
            Close Feed
          </button>
        </div>
      </div>
    </div>
  );
};
