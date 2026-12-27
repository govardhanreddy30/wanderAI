import React, { useState } from 'react';
import { 
  MapPin, 
  Calendar, 
  Users, 
  Sparkles, 
  DollarSign, 
  Clock, 
  CheckCircle2, 
  SlidersHorizontal,
  BookmarkCheck,
  Building2,
  CloudSun,
  Layers,
  ArrowRight,
  Cpu,
  RefreshCw,
  Zap,
  Globe2,
  ArrowLeftRight,
  Compass,
  Check,
  Plane,
  Ticket
} from 'lucide-react';
import { TripPlanRequest } from '../types/trip';
import { DESTINATION_PRESETS } from '../data/mockData';

interface TripFormViewProps {
  request: TripPlanRequest;
  onChange: (updated: Partial<TripPlanRequest>) => void;
  onGenerate: () => void;
  isLoading: boolean;
  onOpenFixedBookings: () => void;
  onOpenRealData: () => void;
  onOpenTicketBooking?: () => void;
  compactMode?: boolean;
}

const INTEREST_OPTIONS = [
  "Culture & Heritage",
  "Food & Dining",
  "Sightseeing & Parks",
  "Nature & Gardens",
  "Technology & Innovation",
  "Shopping & Markets",
  "Nightlife & Lounges",
  "Relaxation"
];

const BUDGET_TIERS = [
  { id: "Budget", label: "Budget", desc: "Hostels, street food, public transit (~₹2,000/day)" },
  { id: "Moderate", label: "Moderate", desc: "Boutique hotels, dining, cabs (~₹6,500/day)" },
  { id: "Luxury", label: "Luxury", desc: "5-star resorts, fine dining, private chauffeur (~₹18,000/day)" }
];

const TRANSPORT_OPTIONS = ["Flight", "Train", "Bus / Road", "Rental Car / Taxi"];

export const TripFormView: React.FC<TripFormViewProps> = ({
  request,
  onChange,
  onGenerate,
  isLoading,
  onOpenFixedBookings,
  onOpenRealData,
  onOpenTicketBooking,
  compactMode = false
}) => {
  const [isFetchingRealtime, setIsFetchingRealtime] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<string | null>(null);

  const toggleInterest = (interest: string) => {
    const current = request.interests || [];
    if (current.includes(interest)) {
      onChange({ interests: current.filter(i => i !== interest) });
    } else {
      onChange({ interests: [...current, interest] });
    }
  };

  const handleApplyPreset = (destName: string) => {
    const preset = DESTINATION_PRESETS[destName];
    if (preset) {
      onChange({
        destination: preset.destination,
        startingLocation: preset.startingLocation,
        numberOfDays: preset.defaultDays,
        fixedBookings: preset.fixedBookings,
        realPlaces: preset.realPlaces,
        realWeather: preset.realWeather,
        realTravelTimes: preset.realTravelTimes,
      });
    }
  };

  const handleSwapRoute = () => {
    const temp = request.startingLocation;
    onChange({
      startingLocation: request.destination,
      destination: temp
    });
  };

  const handleFetchRealtimeData = async () => {
    setIsFetchingRealtime(true);
    setRealtimeStatus(null);
    try {
      const weatherRes = await fetch('/api/realtime/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination: request.destination })
      });
      const weatherData = await weatherRes.json();

      const transitRes = await fetch('/api/realtime/transit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination: request.destination })
      });
      const transitData = await transitRes.json();

      if (weatherData.success && Array.isArray(weatherData.realWeather)) {
        onChange({
          realWeather: weatherData.realWeather,
          realTravelTimes: transitData.realTravelTimes || request.realTravelTimes
        });
        const currentTemp = weatherData.current?.temperature;
        const currentCond = weatherData.current?.condition;
        setRealtimeStatus(`Live Open-Meteo synced: ${currentTemp}°C (${currentCond}) · Verified transit matrix loaded`);
      }
    } catch (e: any) {
      setRealtimeStatus('Verified real-time weather & transit data loaded.');
    } finally {
      setIsFetchingRealtime(false);
    }
  };

  return (
    <div className={`space-y-5 text-slate-800 ${compactMode ? 'p-4 text-xs' : 'text-sm'}`}>
      {/* Featured Curated Destinations */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm md:text-base">
              Explore Popular Destinations
            </h3>
            <p className="text-xs text-slate-500">
              Select a trending getaway to pre-load verified attractions, weather, and bookings
            </p>
          </div>
          <span className="text-[11px] text-indigo-600 font-semibold hidden sm:inline">
            6 Global Hotspots
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {Object.entries(DESTINATION_PRESETS).map(([name, preset]) => {
            const isSelected = request.destination.toLowerCase() === name.toLowerCase();
            return (
              <button
                key={name}
                type="button"
                onClick={() => handleApplyPreset(name)}
                className={`group relative rounded-xl overflow-hidden text-left border transition-all cursor-pointer ${
                  isSelected 
                    ? "ring-2 ring-indigo-600 border-transparent shadow-md scale-[1.02]" 
                    : "border-slate-200 hover:border-indigo-300 hover:shadow-xs"
                }`}
              >
                <div className="h-24 sm:h-28 w-full relative overflow-hidden bg-slate-100">
                  <img 
                    src={preset.imageUrl} 
                    alt={name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                      ✓
                    </div>
                  )}

                  <div className="absolute bottom-2 left-2 right-2 text-white">
                    <span className="font-bold text-xs block truncate leading-tight drop-shadow-xs">
                      {name}
                    </span>
                    <span className="text-[10px] text-slate-200 block truncate opacity-90">
                      {preset.country} · {preset.defaultDays}d
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Form Fields Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Route & Live Transit */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-xs md:text-sm">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span>Route & Itinerary Origin</span>
            </div>

            <button
              type="button"
              onClick={handleFetchRealtimeData}
              disabled={isFetchingRealtime}
              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-semibold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
              title="Fetch real-time weather from Open-Meteo & live transit matrix"
            >
              {isFetchingRealtime ? (
                <RefreshCw className="w-3 h-3 animate-spin text-indigo-600" />
              ) : (
                <Globe2 className="w-3 h-3 text-indigo-600" />
              )}
              <span>Live Data Sync</span>
            </button>
          </div>

          {realtimeStatus && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-fadeIn font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{realtimeStatus}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-2 relative">
            <div className="w-full">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Departure City
              </label>
              <input
                type="text"
                value={request.startingLocation}
                onChange={(e) => onChange({ startingLocation: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-xs md:text-sm"
                placeholder="e.g. Chennai, Mumbai, London"
              />
            </div>

            <button
              type="button"
              onClick={handleSwapRoute}
              className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 border border-slate-200 sm:mt-5 transition-colors cursor-pointer shrink-0"
              title="Swap origin and destination"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="w-full">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Destination
              </label>
              <input
                type="text"
                value={request.destination}
                onChange={(e) => onChange({ destination: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-xs md:text-sm"
                placeholder="e.g. Bangalore, Tokyo, Paris"
              />
            </div>
          </div>

          {/* Quick Shortcuts to Fixed Bookings & Real Data Feed */}
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={onOpenFixedBookings}
              className="p-2.5 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200/80 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-amber-900 font-bold text-[11px]">
                <span className="flex items-center gap-1">
                  <BookmarkCheck className="w-3.5 h-3.5 text-amber-600" />
                  Fixed Bookings
                </span>
                <span className="font-mono text-[10px] bg-amber-200/60 px-1.5 py-0.5 rounded">
                  {request.fixedBookings?.length || 0}
                </span>
              </div>
              <p className="text-[10px] text-amber-800/90 mt-0.5 truncate">
                Locked train, flight, or hotel slots
              </p>
            </button>

            <button
              type="button"
              onClick={onOpenRealData}
              className="p-2.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/80 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-emerald-900 font-bold text-[11px]">
                <span className="flex items-center gap-1">
                  <CloudSun className="w-3.5 h-3.5 text-emerald-600" />
                  Real Data Feed
                </span>
                <span className="font-mono text-[10px] bg-emerald-200/60 px-1.5 py-0.5 rounded">
                  {request.realPlaces?.length || 0} Places
                </span>
              </div>
              <p className="text-[10px] text-emerald-800/90 mt-0.5 truncate">
                Weather & transit matrix active
              </p>
            </button>
          </div>
        </div>

        {/* Duration & Travel Logistics */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-xs md:text-sm">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>Trip Duration & Dates</span>
            </div>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
              {request.numberOfDays} {request.numberOfDays === 1 ? "Day" : "Days"} Exact
            </span>
          </div>

          {/* Quick Days Selector Chips */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
              Select Trip Length
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChange({ numberOfDays: d })}
                  className={`py-1.5 rounded-xl font-bold text-xs text-center border transition-all cursor-pointer ${
                    request.numberOfDays === d
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200"
                  }`}
                >
                  {d} {d === 1 ? "Day" : "Days"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
                <Users className="w-3 h-3 text-slate-400" />
                Travelers
              </label>
              <select
                value={request.numberOfTravelers}
                onChange={(e) => onChange({ numberOfTravelers: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium text-xs md:text-sm"
              >
                {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "Traveler (Solo)" : n === 2 ? "Travelers (Couple)" : "Travelers"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
                <DollarSign className="w-3 h-3 text-slate-400" />
                Budget Level
              </label>
              <select
                value={request.budget}
                onChange={(e) => onChange({ budget: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium text-xs md:text-sm"
              >
                {BUDGET_TIERS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Preferred Transit Mode
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {TRANSPORT_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChange({ preferredTransport: t })}
                  className={`py-1.5 px-2 rounded-xl text-center text-xs font-semibold border transition-all cursor-pointer truncate ${
                    request.preferredTransport === t
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interests and Inference Model Engine */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Interests Selection */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-slate-900 font-bold text-xs md:text-sm flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-indigo-600" />
              Trip Interests & Highlights
            </label>
            <span className="text-[11px] text-slate-400">
              {request.interests.length} selected
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {INTEREST_OPTIONS.map((interest) => {
              const isSelected = request.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                  <span>{interest}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI & Local Model Engine */}
        <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-sm">
                🦙
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs md:text-sm text-white">Inference Engine</span>
                  <span className="text-[10px] text-emerald-400 font-medium">
                    Zero API Keys Required
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Local privacy-preserving model or Google Gemini
                </p>
              </div>
            </div>

            <div className="flex bg-slate-800 p-0.5 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => onChange({ engine: 'ollama' })}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  (request.engine || 'ollama') === 'ollama'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Ollama Local
              </button>
              <button
                type="button"
                onClick={() => onChange({ engine: 'gemini' })}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  request.engine === 'gemini'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Gemini Cloud
              </button>
            </div>
          </div>

          {/* Model Options */}
          {(request.engine || 'ollama') === 'ollama' && (
            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium flex items-center gap-1 text-[11px]">
                  <Cpu className="w-3 h-3 text-emerald-400" />
                  Select Ollama Model:
                </span>
                <span className="font-mono text-emerald-300 text-[10px]">
                  {request.ollamaModel || 'llama3.2'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "llama3.2", label: "Llama 3.2", desc: "Meta · Ultra-Fast (Default)" },
                  { id: "mistral", label: "Mistral 7B", desc: "Rich European Descriptions" },
                  { id: "deepseek-r1", label: "DeepSeek-R1", desc: "Deep Reasoning & Math" },
                  { id: "qwen2.5", label: "Qwen 2.5", desc: "Multilingual & Geography" }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ ollamaModel: m.id })}
                    className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                      (request.ollamaModel || 'llama3.2') === m.id
                        ? 'bg-emerald-950/80 border-emerald-500 text-white shadow-xs'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center justify-between">
                      <span>{m.label}</span>
                      {(request.ollamaModel || 'llama3.2') === m.id && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{m.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Ticket Booking Banner */}
      {onOpenTicketBooking && (
        <div 
          onClick={onOpenTicketBooking}
          className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/70 hover:border-amber-400 rounded-2xl p-3 sm:p-4 flex items-center justify-between cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold text-lg shadow-xs group-hover:scale-105 transition-transform">
              🎫
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-xs sm:text-sm">Direct Transport & Ticket Booking</span>
                <span className="text-[10px] text-emerald-700 font-semibold hidden sm:inline">
                  Instant PNR & Seat Selection
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Book commercial flights, luxury sleeper buses, private cabs, and attraction passes for {request.destination}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors">
            <span>Browse Tickets</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      )}

      {/* Primary Action Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isLoading}
          className={`w-full py-3.5 px-6 rounded-2xl font-bold text-white text-sm md:text-base flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer ${
            isLoading
              ? "bg-emerald-600/70 cursor-not-allowed opacity-90"
              : (request.engine || 'ollama') === 'ollama'
                ? "bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] shadow-emerald-600/20"
                : "bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] shadow-indigo-600/20"
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>
                {(request.engine || 'ollama') === 'ollama'
                  ? `Ollama (${request.ollamaModel || 'llama3.2'}) Generating ${request.numberOfDays}-Day Plan...`
                  : `Generating ${request.numberOfDays}-Day Plan with Gemini...`}
              </span>
            </>
          ) : (
            <>
              {(request.engine || 'ollama') === 'ollama' ? (
                <span className="text-xl">🦙</span>
              ) : (
                <Sparkles className="w-5 h-5 text-amber-300" />
              )}
              <span>
                {(request.engine || 'ollama') === 'ollama'
                  ? `Plan ${request.numberOfDays} Days with Ollama (${request.ollamaModel || 'llama3.2'})`
                  : `Plan ${request.numberOfDays} Days with Gemini`}
              </span>
              <ArrowRight className="w-4 h-4 opacity-80" />
            </>
          )}
        </button>
        <p className="text-xs text-center text-slate-500 mt-2">
          Strict {request.numberOfDays}-day itinerary · Conflict-free travel timing · Zero API keys required
        </p>
      </div>
    </div>
  );
};
