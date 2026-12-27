import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Sparkles, 
  BookmarkCheck, 
  CloudSun, 
  ArrowLeft, 
  Navigation, 
  FileCode, 
  Share2, 
  AlertCircle,
  Calendar,
  Layers,
  Database,
  Globe,
  Bot,
  Check,
  PieChart as PieChartIcon,
  DollarSign,
  Ticket,
  Printer,
  Plus,
  ExternalLink,
  Copy,
  Info,
  Lightbulb,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  Footprints,
  Car,
  Train,
  Bus,
  Shirt,
  Luggage,
  Star,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Compass,
  CheckSquare,
  Square,
  Coins
} from 'lucide-react';
import { TripItinerary, ActivityItem, DayPlan } from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { CostBreakdownPieChart } from './CostBreakdownPieChart';
import { DESTINATION_PRESETS } from '../data/mockData';

interface ItineraryDisplayViewProps {
  itinerary: TripItinerary;
  onBackToForm: () => void;
  modelUsed?: string;
  executionTimeMs?: number;
  requestedDays: number;
  numberOfTravelers?: number;
  budgetTier?: string;
  onOpenChat: () => void;
  onOpenGrounding: () => void;
  onOpenTicketBooking?: () => void;
  compactMode?: boolean;
}

export const ItineraryDisplayView: React.FC<ItineraryDisplayViewProps> = ({
  itinerary: initialItinerary,
  onBackToForm,
  modelUsed = "Ollama (llama3.2)",
  executionTimeMs = 1180,
  requestedDays,
  numberOfTravelers = 2,
  budgetTier = "Moderate",
  onOpenChat,
  onOpenGrounding,
  onOpenTicketBooking,
  compactMode = false
}) => {
  const [itinerary, setItinerary] = useState<TripItinerary>(initialItinerary);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [showAllDays, setShowAllDays] = useState(false);
  const [showJsonRaw, setShowJsonRaw] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'costs'>('schedule');
  const [completedActivities, setCompletedActivities] = useState<Record<string, boolean>>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [shareToast, setShareToast] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Filter & Density state for Day-to-Day planning
  const [timeFilter, setTimeFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [viewDensity, setViewDensity] = useState<'detailed' | 'compact'>('detailed');
  const [expandedBriefings, setExpandedBriefings] = useState<Record<number, boolean>>({ 0: true, 1: true, 2: true });

  // New activity form state
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('14:00 - 15:30');
  const [newCategory, setNewCategory] = useState('Sightseeing');
  const [newLocation, setNewLocation] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDuration, setNewDuration] = useState(60);
  const [newOpeningHours, setNewOpeningHours] = useState('09:00 - 18:00');
  const [newCost, setNewCost] = useState('250');
  const [newTip, setNewTip] = useState('');

  const { currentUser, saveTripToFirestore, signInWithDemoUser } = useAuth();

  const days = itinerary.days || [];
  const currentDay = days[selectedDayIndex] || days[0];

  const presetData = DESTINATION_PRESETS[itinerary.destination];
  const heroImage = presetData?.imageUrl || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&auto=format&fit=crop&q=80";

  const toggleActivityComplete = (actKey: string) => {
    setCompletedActivities(prev => ({
      ...prev,
      [actKey]: !prev[actKey]
    }));
  };

  const toggleDayBriefing = (dayIdx: number) => {
    setExpandedBriefings(prev => ({
      ...prev,
      [dayIdx]: !prev[dayIdx]
    }));
  };

  const handleCopyAddress = (locationText: string, key: string) => {
    navigator.clipboard.writeText(`${locationText}, ${itinerary.destination}`);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2500);
  };

  const handleSaveToFirestore = async () => {
    if (!currentUser) {
      await signInWithDemoUser();
    }
    setIsSaving(true);
    await saveTripToFirestore(itinerary);
    setIsSaving(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(`${itinerary.destination} ${itinerary.totalDays}-Day Itinerary:\n${itinerary.summary}\n\nLink: ${url}`);
    setShareToast(true);
    setTimeout(() => setShareToast(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAddCustomActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newActivity: ActivityItem = {
      time: newTime,
      title: newTitle,
      description: newDesc || `Custom stop in ${itinerary.destination}.`,
      location: newLocation || itinerary.destination,
      category: newCategory,
      durationMinutes: Number(newDuration) || 60,
      estimatedCost: Number(newCost) || 0,
      costNote: newCost ? `₹${newCost} estimated spend` : "Free access",
      openingHours: newOpeningHours || "09:00 - 18:00",
      insiderTip: newTip || "Added by traveler to custom daily route.",
      whatToBring: ["Comfortable shoes", "Water bottle", "Phone/Camera"],
      travelFromPrevious: "10 mins walking",
      transitMode: "walk",
      transitDurationMinutes: 10,
      transitDistanceKm: "0.8 km"
    };

    setItinerary(prev => {
      const updatedDays = [...prev.days];
      const targetDay = { ...updatedDays[selectedDayIndex] };
      targetDay.activities = [...(targetDay.activities || []), newActivity];
      updatedDays[selectedDayIndex] = targetDay;
      return { ...prev, days: updatedDays };
    });

    setNewTitle('');
    setNewDesc('');
    setNewLocation('');
    setNewTip('');
    setShowAddModal(false);
  };

  // Helper to determine time-of-day phase
  const getActivityTimePhase = (timeStr: string): 'morning' | 'afternoon' | 'evening' => {
    const hour = parseInt(timeStr?.slice(0, 2) || '10', 10);
    if (isNaN(hour) || hour < 12) return 'morning';
    if (hour < 17) return 'afternoon';
    return 'evening';
  };

  const getTimePhaseBadge = (phase: 'morning' | 'afternoon' | 'evening') => {
    switch (phase) {
      case 'morning':
        return {
          icon: <Sunrise className="w-3.5 h-3.5 text-amber-500" />,
          label: 'Morning',
          bg: 'bg-amber-50 text-amber-700 border-amber-200'
        };
      case 'afternoon':
        return {
          icon: <Sun className="w-3.5 h-3.5 text-orange-500" />,
          label: 'Midday / Afternoon',
          bg: 'bg-orange-50 text-orange-700 border-orange-200'
        };
      case 'evening':
        return {
          icon: <Sunset className="w-3.5 h-3.5 text-indigo-500" />,
          label: 'Evening & Night',
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200'
        };
    }
  };

  const getCategoryStyle = (category?: string) => {
    const cat = (category || 'sightseeing').toLowerCase();
    if (cat.includes('dining') || cat.includes('food') || cat.includes('lunch') || cat.includes('dinner')) {
      return {
        badge: 'bg-amber-100/80 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
        label: 'Dining & Flavors'
      };
    }
    if (cat.includes('culture') || cat.includes('heritage') || cat.includes('museum') || cat.includes('palace')) {
      return {
        badge: 'bg-purple-100/80 text-purple-800 border-purple-200',
        dot: 'bg-purple-500',
        label: 'Culture & Heritage'
      };
    }
    if (cat.includes('transit') || cat.includes('arrival') || cat.includes('flight') || cat.includes('train')) {
      return {
        badge: 'bg-sky-100/80 text-sky-800 border-sky-200',
        dot: 'bg-sky-500',
        label: 'Transit & Journey'
      };
    }
    if (cat.includes('lodging') || cat.includes('hotel') || cat.includes('stay')) {
      return {
        badge: 'bg-rose-100/80 text-rose-800 border-rose-200',
        dot: 'bg-rose-500',
        label: 'Hotel & Check-in'
      };
    }
    if (cat.includes('nature') || cat.includes('park') || cat.includes('garden') || cat.includes('lake')) {
      return {
        badge: 'bg-emerald-100/80 text-emerald-800 border-emerald-200',
        dot: 'bg-emerald-500',
        label: 'Nature & Parks'
      };
    }
    if (cat.includes('shopping') || cat.includes('market') || cat.includes('bazaar')) {
      return {
        badge: 'bg-teal-100/80 text-teal-800 border-teal-200',
        dot: 'bg-teal-500',
        label: 'Shopping & Bazaars'
      };
    }
    return {
      badge: 'bg-blue-100/80 text-blue-800 border-blue-200',
      dot: 'bg-blue-500',
      label: 'Sightseeing'
    };
  };

  const getTransitIcon = (mode?: string) => {
    const m = (mode || '').toLowerCase();
    if (m.includes('train')) return <Train className="w-3.5 h-3.5 text-indigo-600" />;
    if (m.includes('metro')) return <Train className="w-3.5 h-3.5 text-purple-600" />;
    if (m.includes('cab') || m.includes('taxi') || m.includes('auto')) return <Car className="w-3.5 h-3.5 text-amber-600" />;
    if (m.includes('bus')) return <Bus className="w-3.5 h-3.5 text-emerald-600" />;
    return <Footprints className="w-3.5 h-3.5 text-slate-500" />;
  };

  // Helper to format ISO date to "Thursday, Aug 20, 2026"
  const formatFriendlyDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  // Calculate day completion progress
  const getDayProgress = (day: DayPlan, dayIdx: number) => {
    const acts = day.activities || [];
    if (acts.length === 0) return { completed: 0, total: 0, percent: 0 };
    let completed = 0;
    acts.forEach((_, aIdx) => {
      if (completedActivities[`d${dayIdx}-a${aIdx}`]) completed++;
    });
    return {
      completed,
      total: acts.length,
      percent: Math.round((completed / acts.length) * 100)
    };
  };

  // Filter activities by time filter
  const filterActivities = (acts: ActivityItem[]) => {
    if (timeFilter === 'all') return acts;
    return acts.filter(act => getActivityTimePhase(act.time) === timeFilter);
  };

  return (
    <div className={`space-y-4 text-slate-800 ${compactMode ? 'p-2 text-xs' : 'text-sm'}`}>
      {/* Top Bar Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={onBackToForm}
          className="flex items-center gap-1.5 text-slate-600 hover:text-indigo-600 font-semibold text-xs md:text-sm cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Edit Trip Parameters</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={onOpenGrounding}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            title="Explore places on Google Maps"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden sm:inline">Explore</span>
            <span>Maps</span>
          </button>

          <button
            onClick={onOpenChat}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            title="Chat with Travel Concierge"
          >
            <Bot className="w-3.5 h-3.5 text-indigo-600" />
            <span>AI Concierge</span>
          </button>

          {onOpenTicketBooking && (
            <button
              onClick={onOpenTicketBooking}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              title="Book Real-Life Tickets (Flight, Train, Bus, Cab, Passes)"
            >
              <Ticket className="w-3.5 h-3.5 text-amber-600" />
              <span>Book Travel</span>
            </button>
          )}

          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            title="Share Itinerary"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors hidden sm:flex"
            title="Print or Export PDF"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print</span>
          </button>

          <button
            onClick={() => setShowJsonRaw(!showJsonRaw)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            title="Inspect Raw Structured JSON Output"
          >
            <FileCode className="w-3.5 h-3.5 text-slate-500" />
            <span>{showJsonRaw ? "UI" : "JSON"}</span>
          </button>
        </div>
      </div>

      {/* Share Toast Notification */}
      {shareToast && (
        <div className="p-3 bg-slate-900 text-white rounded-xl text-xs flex items-center justify-between shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>Itinerary summary and link copied to clipboard!</span>
          </div>
          <span className="text-[10px] text-slate-400">Ready to share</span>
        </div>
      )}

      {/* Destination Hero Card */}
      <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200 bg-slate-900 text-white">
        <div className="h-44 sm:h-56 md:h-64 w-full relative">
          <img 
            src={heroImage} 
            alt={itinerary.destination} 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-black/30" />
        </div>

        <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-200">
              <span className="bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-lg">
                {itinerary.startingLocation} → {itinerary.destination}
              </span>
              <span>·</span>
              <span>{itinerary.totalDays} Days</span>
              <span>·</span>
              <span>{numberOfTravelers} {numberOfTravelers === 1 ? 'Traveler' : 'Travelers'}</span>
              <span>·</span>
              <span className="bg-amber-500/20 text-amber-200 px-2 py-0.5 rounded-md font-semibold">
                {budgetTier} Budget
              </span>
            </div>

            <button
              onClick={handleSaveToFirestore}
              disabled={isSaving}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md ${
                savedSuccess 
                  ? 'bg-emerald-500 text-white' 
                  : 'bg-white text-slate-900 hover:bg-slate-100'
              }`}
            >
              {savedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved to My Trips</span>
                </>
              ) : (
                <>
                  <Database className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isSaving ? "Saving..." : "Save Itinerary"}</span>
                </>
              )}
            </button>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs uppercase tracking-wider text-amber-300 font-bold">
                Curated Day-to-Day Travel Plan
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-1.5">
              {itinerary.destination}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 line-clamp-2 max-w-3xl leading-relaxed">
              {itinerary.summary}
            </p>
            <div className="mt-2 text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
              <span>Engine: {modelUsed}</span>
              <span>·</span>
              <span>Inference: {executionTimeMs}ms</span>
              <span>·</span>
              <span className="text-amber-300 font-semibold">{itinerary.fixedBookingsIncorporated || 2} Fixed Bookings Preserved</span>
              <span>·</span>
              <span className="text-emerald-300">Live Weather Grounded</span>
            </div>
          </div>
        </div>
      </div>

      {/* Raw JSON View */}
      {showJsonRaw ? (
        <div className="bg-slate-900 text-slate-200 p-4 rounded-2xl font-mono text-xs overflow-x-auto max-h-[600px] border border-slate-800">
          <pre>{JSON.stringify(itinerary, null, 2)}</pre>
        </div>
      ) : (
        <>
          {/* View Mode Toggle: Day Schedule vs Cost Analysis */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-2 gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className={`px-4 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'schedule'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Day-by-Day Detailed Plan ({days.length} Days)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('costs')}
                className={`px-4 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'costs'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <PieChartIcon className="w-4 h-4" />
                <span>Budget & Costs Breakdown</span>
              </button>
            </div>

            {activeTab === 'schedule' && (
              <div className="flex items-center gap-2">
                {/* Density Selector */}
                <div className="flex items-center bg-slate-100 rounded-xl p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setViewDensity('detailed')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      viewDensity === 'detailed' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Show rich detailed cards with insider tips, what to bring, and hours"
                  >
                    Detailed
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewDensity('compact')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      viewDensity === 'compact' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Show compact quick run-sheet"
                  >
                    Quick Run-Sheet
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="px-3 py-1.5 rounded-xl font-semibold text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Stop</span>
                </button>
              </div>
            )}
          </div>

          {/* Tab 1: Day Schedule with Perfect Day-to-Day Information */}
          {activeTab === 'schedule' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Timeline (8 cols) */}
              <div className="lg:col-span-8 space-y-4">
                {/* Day Navigation & Time Phase Filters */}
                <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Day:</span>
                    <button
                      type="button"
                      onClick={() => setShowAllDays(!showAllDays)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                        showAllDays
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200"
                      }`}
                    >
                      {showAllDays ? "Single Day Focus" : "View All Days Together"}
                    </button>
                  </div>

                  {/* Day Buttons Horizontal Scroll */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {days.map((day, idx) => {
                      const prog = getDayProgress(day, idx);
                      const isSelected = !showAllDays && selectedDayIndex === idx;

                      return (
                        <button
                          key={day.day || idx}
                          type="button"
                          onClick={() => {
                            setSelectedDayIndex(idx);
                            setShowAllDays(false);
                          }}
                          className={`px-3.5 py-2 rounded-xl font-bold text-xs shrink-0 transition-all cursor-pointer border text-left flex flex-col gap-0.5 ${
                            isSelected
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                              : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 justify-between w-full">
                            <span>Day {day.day}</span>
                            {prog.total > 0 && (
                              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-semibold ${
                                isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {prog.completed}/{prog.total}
                              </span>
                            )}
                          </div>
                          <span className={`text-[11px] font-normal truncate max-w-[110px] ${
                            isSelected ? 'text-indigo-100' : 'text-slate-500'
                          }`}>
                            {day.date ? formatFriendlyDate(day.date).split(',')[0] : `Day ${idx + 1}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Time Phase Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1 mr-1">
                      <Clock className="w-3 h-3" /> Filter Time:
                    </span>
                    {(['all', 'morning', 'afternoon', 'evening'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTimeFilter(mode)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors capitalize ${
                          timeFilter === mode
                            ? 'bg-slate-900 text-white shadow-2xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                        }`}
                      >
                        {mode === 'all' ? 'All Stops' : mode === 'morning' ? '🌅 Morning' : mode === 'afternoon' ? '☀️ Afternoon' : '🌆 Evening / Night'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Day Cards Rendering */}
                {(showAllDays ? days : [currentDay]).filter(Boolean).map((day, dayIndex) => {
                  const actualDayIndex = showAllDays ? dayIndex : selectedDayIndex;
                  const prog = getDayProgress(day, actualDayIndex);
                  const filteredActivities = filterActivities(day.activities || []);
                  const isBriefingOpen = expandedBriefings[actualDayIndex] !== false;

                  return (
                    <div key={day.day || dayIndex} className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
                      {/* Day Header */}
                      <div className="space-y-3 border-b border-slate-100 pb-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg">
                                Day {day.day}
                              </span>
                              <span className="text-xs font-semibold text-slate-500">
                                {formatFriendlyDate(day.date)}
                              </span>
                              {day.neighborhood && (
                                <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-slate-400" />
                                  <span className="truncate max-w-xs">{day.neighborhood}</span>
                                </span>
                              )}
                            </div>
                            <h3 className="font-bold text-slate-900 text-lg mt-1 tracking-tight">
                              {day.theme || `Exploring ${itinerary.destination} Highlights`}
                            </h3>
                          </div>

                          {day.dayWeather && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-semibold shadow-2xs">
                              <CloudSun className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>{day.dayWeather}</span>
                            </div>
                          )}
                        </div>

                        {/* Day Completion Progress Bar */}
                        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                            <span className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Day Itinerary Progress:</span>
                              <strong className="text-slate-900">{prog.completed} of {prog.total} stops completed</strong>
                            </span>
                            <span className="font-mono text-emerald-700 font-bold">{prog.percent}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-emerald-500 h-full transition-all duration-300 rounded-full"
                              style={{ width: `${prog.percent}%` }}
                            />
                          </div>
                        </div>

                        {/* Daily Metric Badges */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                          <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Active Time</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 text-indigo-600" />
                              <span>~{(day.activities || []).reduce((acc, a) => acc + (a.durationMinutes || 60), 0) / 60 >= 1 
                                ? `${Math.floor((day.activities || []).reduce((acc, a) => acc + (a.durationMinutes || 60), 0) / 60)}h ${(day.activities || []).reduce((acc, a) => acc + (a.durationMinutes || 60), 0) % 60}m`
                                : `${(day.activities || []).reduce((acc, a) => acc + (a.durationMinutes || 60), 0)}m`}
                              </span>
                            </span>
                          </div>

                          <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Daily Transit</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5 truncate" title={day.transitSummary || "Urban transit"}>
                              <Navigation className="w-3 h-3 text-sky-600 shrink-0" />
                              <span className="truncate">~45 mins transit</span>
                            </span>
                          </div>

                          <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Est. Day Spend</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5 truncate" title={day.dailyBudgetEstimate}>
                              <Coins className="w-3 h-3 text-amber-600 shrink-0" />
                              <span className="truncate">{day.dailyBudgetEstimate?.split('(')[0]?.trim() || `~₹${(2400 * numberOfTravelers).toLocaleString()}`}</span>
                            </span>
                          </div>

                          <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Stops</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              <Compass className="w-3 h-3 text-emerald-600" />
                              <span>{(day.activities || []).length} Curated Stops</span>
                            </span>
                          </div>
                        </div>

                        {/* Collapsible Day Essentials & Insider Briefing Banner */}
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => toggleDayBriefing(actualDayIndex)}
                            className="w-full p-3 flex items-center justify-between font-bold text-xs text-amber-950 hover:bg-amber-100/50 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <Lightbulb className="w-4 h-4 text-amber-600" />
                              <span>Day {day.day} Essentials, Pro-Tips & Packing Advice</span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-500 text-[11px] font-normal">
                              <span>{isBriefingOpen ? 'Hide' : 'Show Details'}</span>
                              {isBriefingOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </div>
                          </button>

                          {isBriefingOpen && (
                            <div className="p-3.5 pt-1 space-y-3 text-xs border-t border-amber-200/60 text-slate-700">
                              {/* Pro-Tips */}
                              {day.proTips && day.proTips.length > 0 && (
                                <div className="space-y-1.5">
                                  <span className="font-bold text-amber-950 flex items-center gap-1 text-[11px] uppercase tracking-wider">
                                    💡 Local Insider Pro-Tips for this Day:
                                  </span>
                                  <ul className="space-y-1">
                                    {day.proTips.map((tip, tIdx) => (
                                      <li key={tIdx} className="flex items-start gap-2 bg-white/70 p-2 rounded-lg border border-amber-100">
                                        <span className="w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                                          {tIdx + 1}
                                        </span>
                                        <span className="text-slate-800 leading-snug">{tip}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Attire & Commute Plan */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                {day.clothingAdvice && (
                                  <div className="bg-white/80 p-2.5 rounded-xl border border-amber-100 space-y-1">
                                    <span className="font-bold text-slate-900 flex items-center gap-1.5 text-[11px]">
                                      <Shirt className="w-3.5 h-3.5 text-indigo-600" />
                                      <span>Recommended Attire:</span>
                                    </span>
                                    <p className="text-slate-600 leading-relaxed text-[11px]">
                                      {day.clothingAdvice}
                                    </p>
                                  </div>
                                )}

                                {day.transitSummary && (
                                  <div className="bg-white/80 p-2.5 rounded-xl border border-amber-100 space-y-1">
                                    <span className="font-bold text-slate-900 flex items-center gap-1.5 text-[11px]">
                                      <Navigation className="w-3.5 h-3.5 text-sky-600" />
                                      <span>Commute & Transit Plan:</span>
                                    </span>
                                    <p className="text-slate-600 leading-relaxed text-[11px]">
                                      {day.transitSummary}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Activities Timeline */}
                      <div className="space-y-4 pt-1">
                        {filteredActivities.length === 0 ? (
                          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            <Clock className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                            <p className="font-bold text-slate-700 text-sm">No activities match '{timeFilter}' filter</p>
                            <p className="text-xs text-slate-500 mt-1">Switch to 'All Stops' to see the complete day schedule.</p>
                            <button
                              onClick={() => setTimeFilter('all')}
                              className="mt-3 px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                            >
                              Show All Stops
                            </button>
                          </div>
                        ) : (
                          filteredActivities.map((act, actIdx) => {
                            const actKey = `d${actualDayIndex}-a${actIdx}`;
                            const isDone = !!completedActivities[actKey];
                            const phase = getActivityTimePhase(act.time);
                            const phaseBadge = getTimePhaseBadge(phase);
                            const catStyle = getCategoryStyle(act.category);

                            return (
                              <div key={actIdx} className="relative group">
                                {/* Transit Connector from Previous Stop */}
                                {actIdx > 0 && act.travelFromPrevious && (
                                  <div className="flex items-center gap-2.5 py-2 px-3 my-1 ml-4 border-l-2 border-dashed border-indigo-200 text-xs text-slate-500">
                                    <div className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
                                      {getTransitIcon(act.transitMode)}
                                    </div>
                                    <div className="flex-1 flex flex-wrap items-center justify-between gap-1">
                                      <span className="font-medium text-slate-700">
                                        {act.travelFromPrevious}
                                      </span>
                                      {act.transitDistanceKm && (
                                        <span className="text-[10px] text-slate-400 font-mono">
                                          ({act.transitDistanceKm})
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {/* Main Activity Card */}
                                <div 
                                  className={`rounded-2xl p-4 border transition-all ${
                                    act.isFixedBooking
                                      ? "bg-amber-50/70 border-amber-200 shadow-2xs ring-1 ring-amber-300/40"
                                      : isDone
                                        ? "bg-slate-50/80 border-slate-200 opacity-70"
                                        : "bg-white border-slate-200 hover:border-indigo-200 hover:shadow-xs"
                                  }`}
                                >
                                  {/* Card Top Row: Time, Category, Fixed Booking Badge & Visited Checkbox */}
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {/* Interactive Visited Toggle */}
                                      <button
                                        type="button"
                                        onClick={() => toggleActivityComplete(actKey)}
                                        className={`w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer transition-all ${
                                          isDone 
                                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs' 
                                            : 'border-slate-300 hover:border-indigo-400 bg-white text-transparent hover:text-slate-300'
                                        }`}
                                        title={isDone ? "Mark as not visited" : "Check off as visited"}
                                      >
                                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                                      </button>

                                      {/* Time Slot Pill */}
                                      <span className="font-mono font-bold text-indigo-900 bg-indigo-50/80 border border-indigo-100 px-2.5 py-1 rounded-xl text-xs flex items-center gap-1.5">
                                        {phaseBadge.icon}
                                        <span>{act.time}</span>
                                      </span>

                                      {/* Duration Badge */}
                                      <span className="text-xs text-slate-500 flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-slate-400" />
                                        <span>{act.durationMinutes} mins</span>
                                      </span>

                                      {/* Fixed Booking Pill */}
                                      {act.isFixedBooking && (
                                        <span className="px-2 py-0.5 bg-amber-500 text-slate-950 font-bold rounded-lg text-[10px] uppercase tracking-wider shadow-2xs">
                                          Confirmed Reservation
                                        </span>
                                      )}
                                    </div>

                                    {/* Category Pill */}
                                    {act.category && (
                                      <span className={`text-[11px] px-2.5 py-0.5 rounded-lg font-semibold border flex items-center gap-1.5 ${catStyle.badge}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`} />
                                        <span>{act.category}</span>
                                      </span>
                                    )}
                                  </div>

                                  {/* Title & Strikethrough if completed */}
                                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                                    <h4 className={`font-bold text-slate-900 text-base leading-snug ${isDone ? 'line-through text-slate-400' : ''}`}>
                                      {act.title}
                                    </h4>
                                    {act.rating && (
                                      <span className="flex items-center gap-1 text-amber-600 font-bold text-xs shrink-0 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                        <span>{act.rating.toFixed(1)}</span>
                                      </span>
                                    )}
                                  </div>

                                  {/* Description */}
                                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-1.5">
                                    {act.description}
                                  </p>

                                  {/* Detailed Mode: Metadata Grid (Hours, Admission, Best Time, What to bring) */}
                                  {viewDensity === 'detailed' && (
                                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                                      {act.openingHours && (
                                        <div className="flex items-start gap-1.5 text-slate-700">
                                          <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                                          <div>
                                            <span className="font-bold text-slate-900">Hours: </span>
                                            <span>{act.openingHours}</span>
                                          </div>
                                        </div>
                                      )}

                                      {act.costNote && (
                                        <div className="flex items-start gap-1.5 text-slate-700">
                                          <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                          <div>
                                            <span className="font-bold text-slate-900">Cost: </span>
                                            <span>{act.costNote}</span>
                                          </div>
                                        </div>
                                      )}

                                      {act.bestTimeToVisit && (
                                        <div className="flex items-start gap-1.5 text-slate-700 sm:col-span-2">
                                          <Sun className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                                          <div>
                                            <span className="font-bold text-slate-900">Optimal Time: </span>
                                            <span>{act.bestTimeToVisit}</span>
                                          </div>
                                        </div>
                                      )}

                                      {act.whatToBring && act.whatToBring.length > 0 && (
                                        <div className="flex items-start gap-1.5 text-slate-700 sm:col-span-2">
                                          <Luggage className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                          <div className="flex flex-wrap items-center gap-1">
                                            <span className="font-bold text-slate-900">Pack: </span>
                                            {act.whatToBring.map((item, iIdx) => (
                                              <span key={iIdx} className="bg-white border border-slate-200 text-slate-600 px-1.5 py-0.2 rounded text-[10px]">
                                                {item}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Insider Pro-Tip Callout */}
                                  {act.insiderTip && (
                                    <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 flex items-start gap-2">
                                      <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                      <div className="flex-1 leading-snug">
                                        <strong className="font-bold text-amber-900">Insider Tip: </strong>
                                        <span>{act.insiderTip}</span>
                                      </div>
                                    </div>
                                  )}

                                  {/* Card Action Footer: Location, Copy Address, Maps Link & Direct Booking */}
                                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    {/* Location with Copy Button */}
                                    <div className="flex items-center gap-1.5 truncate max-w-sm">
                                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      <span className="truncate text-slate-600 font-medium text-[11px] sm:text-xs">
                                        {act.location}
                                      </span>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {/* Copy Address Button */}
                                      <button
                                        type="button"
                                        onClick={() => handleCopyAddress(act.location, actKey)}
                                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                                        title="Copy venue address for Uber / Ola / Taxi"
                                      >
                                        {copiedKey === actKey ? (
                                          <>
                                            <Check className="w-3 h-3 text-emerald-600" />
                                            <span className="text-emerald-700 font-bold">Copied!</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="w-3 h-3 text-slate-500" />
                                            <span>Copy Address</span>
                                          </>
                                        )}
                                      </button>

                                      {/* Google Maps Search & Directions */}
                                      <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(act.location + ', ' + itinerary.destination)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-medium text-[11px] flex items-center gap-1 transition-colors"
                                        title="Open location on Google Maps"
                                      >
                                        <span>Maps</span>
                                        <ExternalLink className="w-3 h-3 text-blue-500" />
                                      </a>

                                      {/* Ask Concierge */}
                                      <button
                                        type="button"
                                        onClick={onOpenChat}
                                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg font-medium text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                                        title="Ask AI Concierge about this venue"
                                      >
                                        <Bot className="w-3 h-3 text-indigo-600" />
                                        <span>Ask AI</span>
                                      </button>

                                      {/* Ticket Booking Pass Button if transit/attraction */}
                                      {onOpenTicketBooking && (
                                        <button
                                          type="button"
                                          onClick={onOpenTicketBooking}
                                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg font-medium text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                                          title="Book entry pass, cab, or transit ticket"
                                        >
                                          <Ticket className="w-3 h-3 text-amber-600" />
                                          <span>Book Pass</span>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Cost Snapshot, Destination Weather & Quick Booking (4 cols) */}
              <div className="lg:col-span-4 space-y-4">
                {/* Cost Distribution Snapshot */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <PieChartIcon className="w-4 h-4 text-amber-500" />
                      <span>Budget Breakdown</span>
                    </h3>
                    <button
                      onClick={() => setActiveTab('costs')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      View Full Analysis →
                    </button>
                  </div>
                  <CostBreakdownPieChart
                    itinerary={itinerary}
                    numberOfTravelers={numberOfTravelers}
                    budgetTier={budgetTier}
                    compactMode={true}
                  />
                </div>

                {/* Destination Weather & Packing Advice */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2">
                    <CloudSun className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Trip Weather & Seasonal Advice</h3>
                  </div>

                  <div className="space-y-2 text-xs">
                    {presetData?.realWeather?.map((w, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <div className="flex items-center justify-between font-bold text-slate-800">
                          <span>{formatFriendlyDate(w.date)}</span>
                          <span className="text-emerald-700 font-mono">{w.temperature}</span>
                        </div>
                        <p className="text-slate-600 leading-snug">{w.advice}</p>
                      </div>
                    )) || (
                      <p className="text-slate-500 text-xs">
                        Pleasant weather expected for {itinerary.destination}. Light layers and walking shoes recommended.
                      </p>
                    )}
                  </div>
                </div>

                {/* Direct Booking Quick Card */}
                {onOpenTicketBooking && (
                  <div className="bg-gradient-to-br from-amber-500/15 via-white to-indigo-500/10 rounded-2xl p-4 border border-amber-200 shadow-2xs space-y-3">
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-amber-600" />
                      <h3 className="font-bold text-slate-900 text-sm">Real-Life Ticket Booking</h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Need transport from <strong>{itinerary.startingLocation}</strong> to <strong>{itinerary.destination}</strong>? Lock in flights, express trains, sleeper buses, or private cabs with instant PNR.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenTicketBooking}
                      className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      <span>Search & Book Tickets Now</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Full Budget & Costs Analysis */}
          {activeTab === 'costs' && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Comprehensive Trip Cost Distribution
                </h3>
                <p className="text-xs text-slate-500">
                  Estimated expenditure modeling for {numberOfTravelers} {numberOfTravelers === 1 ? 'traveler' : 'travelers'} across {itinerary.totalDays} days in {itinerary.destination}.
                </p>
              </div>

              <CostBreakdownPieChart
                itinerary={itinerary}
                numberOfTravelers={numberOfTravelers}
                budgetTier={budgetTier}
                compactMode={false}
              />
            </div>
          )}
        </>
      )}

      {/* Add Custom Activity Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Add Custom Stop to Day {days[selectedDayIndex]?.day || 1} ({formatFriendlyDate(days[selectedDayIndex]?.date || '')})
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomActivity} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Place / Activity Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Dinner at Toit Brewpub, Sunset Walk at Ulsoor Lake"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Time Slot (HH:mm - HH:mm)</label>
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="14:00 - 15:30"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                  >
                    <option value="Sightseeing">Sightseeing & Landmarks</option>
                    <option value="Dining">Dining & Culinary</option>
                    <option value="Culture">Culture & Heritage</option>
                    <option value="Nature">Nature & Parks</option>
                    <option value="Shopping">Shopping & Bazaars</option>
                    <option value="Relaxation">Relaxation & Wellness</option>
                    <option value="Transit">Transit & Journey</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Location / Street Address</label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g. 100 Feet Rd, Indiranagar, Bengaluru"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Opening Hours</label>
                  <input
                    type="text"
                    value={newOpeningHours}
                    onChange={(e) => setNewOpeningHours(e.target.value)}
                    placeholder="e.g. 09:00 - 22:00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estimated Cost (₹ INR)</label>
                  <input
                    type="number"
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    placeholder="e.g. 350"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (Minutes)</label>
                  <input
                    type="number"
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    placeholder="60"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Insider Pro-Tip / Secret</label>
                <input
                  type="text"
                  value={newTip}
                  onChange={(e) => setNewTip(e.target.value)}
                  placeholder="e.g. Request terrace table for sunset views, try their signature brew"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Highlights & Description</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Atmospheric brewpub known for artisanal sourdough flatbreads and vibrant indoor garden vibes."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  Add Stop to Day {days[selectedDayIndex]?.day || 1}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
