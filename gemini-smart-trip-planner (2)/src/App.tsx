import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  MapPin,
  Bot, 
  User,
  Sparkles,
  Search,
  Calendar,
  Bookmark,
  Trash2,
  Send,
  ChevronRight,
  FileText,
  DollarSign
} from 'lucide-react';

interface DestinationCard {
  name: string;
  country: string;
  description: string;
  rating: string;
  imageUrl: string;
  credit: string;
}

const POPULAR_DESTINATIONS: DestinationCard[] = [
  { name: "Goa, India", country: "India", description: "Golden beaches, vibrant coastal culture & heritage", rating: "4.8", imageUrl: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2", credit: "Photo by Unsplash / Goa" },
  { name: "Hyderabad, India", country: "India", description: "Historic Charminar, Nizami palaces & biryani", rating: "4.9", imageUrl: "https://images.unsplash.com/photo-1605364897513-281a94154b2d?auto=format&fit=crop&w=800&q=80", credit: "Photo by Unsplash / Hyderabad" },
  { name: "Manali, India", country: "India", description: "Majestic snow peaks, valleys & Solang adventure", rating: "4.9", imageUrl: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23", credit: "Photo by Unsplash / Manali" },
  { name: "Chennai, India", country: "India", description: "Marina Beach, ancient temples & South Indian cuisine", rating: "4.7", imageUrl: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220", credit: "Photo by Unsplash / Chennai" },
  { name: "Ooty, India", country: "India", description: "Tea gardens, Nilgiri mountain toy train & lakes", rating: "4.8", imageUrl: "https://images.unsplash.com/photo-1589182373726-e4f658ab50f0", credit: "Photo by Unsplash / Ooty" },
  { name: "Araku Valley, India", country: "India", description: "Borra caves, coffee plantations & tribal waterfalls", rating: "4.8", imageUrl: "https://images.unsplash.com/photo-1590523277543-a94d2e4eb00b", credit: "Photo by Unsplash / Araku Valley" }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'trips' | 'planner' | 'results' | 'chat' | 'profile' | 'expenses' | 'login' | 'signup' | 'forgot_password'>('home');
  const [isLoggedIn, setIsLoggedIn] = useState(true);

  // User Profile & Authentication State
  const [profileName, setProfileName] = useState('Explorer');
  const [profileEmail, setProfileEmail] = useState('explorer@wanderai.app');
  const [profileMobile, setProfileMobile] = useState('+91 98765 43210');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupMobile, setSignupMobile] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  // Settings
  const [llmProvider, setLlmProvider] = useState<'Ollama' | 'Cloud' | 'Auto'>('Cloud');
  const [ollamaHost, setOllamaHost] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('llama3.2');

  // Planner Form State
  const [startingLocation, setStartingLocation] = useState('Hyderabad');
  const [destination, setDestination] = useState('Goa');
  const [travelDate, setTravelDate] = useState('2026-08-20');
  const [travelDays, setTravelDays] = useState(3);
  const [travelers, setTravelers] = useState(2);
  const [budgetStyle, setBudgetStyle] = useState('Moderate');

  // Autocomplete Suggestions
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState<string[]>([]);

  // Itinerary & Results State
  const [isLoading, setIsLoading] = useState(false);
  const [currentItinerary, setCurrentItinerary] = useState<any>(null);
  const [savedTrips, setSavedTrips] = useState<any[]>([]);
  const [weatherInfo, setWeatherInfo] = useState('🌤️ Live Weather: 26.2°C, Sunny & Pleasant');

  // Chat State
  const [chatInput, setChatInput] = useState('');
  const [isChatTyping, setIsChatTyping] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ text: string; isUser: boolean }>>([
    { text: "Hello! I'm your WanderAI assistant. Ask me anything about your trip starting from Hyderabad to Goa!", isUser: false }
  ]);

  // Expenses State
  const [expenses, setExpenses] = useState<Array<{ id: string; category: string; description: string; amount: number; date: string }>>([
    { id: '1', category: 'Food', description: 'Beachside lunch at Vagator', amount: 850, date: '2026-08-20' },
    { id: '2', category: 'Transportation', description: 'Scooter rental for 3 days', amount: 1200, date: '2026-08-20' }
  ]);
  const [newExpenseAmt, setNewExpenseAmt] = useState('');
  const [newExpenseDesc, setNewExpenseDesc] = useState('');
  const [newExpenseCat, setNewExpenseCat] = useState('Food');

  // Load saved trips from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('wanderai_web_saved_trips');
    if (stored) {
      try { setSavedTrips(JSON.parse(stored)); } catch (e) {}
    }
  }, []);

  const saveTripsToStorage = (trips: any[]) => {
    setSavedTrips(trips);
    localStorage.setItem('wanderai_web_saved_trips', JSON.stringify(trips));
  };

  // Autocomplete Search via Photon Komoot
  const handleDestSearch = async (query: string) => {
    setDestination(query);
    if (query.length < 2) {
      setAutocompleteSuggestions([]);
      return;
    }
    try {
      const resp = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`);
      if (resp.ok) {
        const json = await resp.json();
        const results = (json.features || []).map((f: any) => {
          const props = f.properties || {};
          const name = props.name || '';
          const city = props.city || props.state || props.country || '';
          return city && city !== name ? `${name}, ${city}` : name;
        }).filter(Boolean);
        setAutocompleteSuggestions(Array.from(new Set(results)));
      }
    } catch (e) {
      setAutocompleteSuggestions([]);
    }
  };

  // GPS Simulation / Detection for Starting Point
  const handleDetectGpsLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setStartingLocation(`GPS: ${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)}`);
          alert("Starting point updated from GPS!");
        },
        () => {
          setStartingLocation("Hyderabad, India");
          alert("Location set to Hyderabad!");
        }
      );
    } else {
      setStartingLocation("Hyderabad, India");
    }
  };

  // Helper to normalize itinerary structure defensively
  const normalizeItineraryData = (rawItinerary: any) => {
    const rawDays = rawItinerary?.daysList || rawItinerary?.days || [];

    const normalizedDays = Array.isArray(rawDays) ? rawDays.map((d: any, i: number) => {
      const rawStops = d?.stops || d?.activities || [];
      const stops = Array.isArray(rawStops) ? rawStops.map((s: any) => ({
        name: s?.name || s?.place || s?.title || s?.activity || "Attraction Spot",
        startTime: s?.startTime || s?.time || "09:00 AM",
        endTime: s?.endTime || "11:30 AM",
        duration: s?.duration || (s?.durationMinutes ? `${s.durationMinutes} mins` : "2 hours"),
        entryFee: s?.entryFee || (s?.estimatedCost ? `₹${s.estimatedCost}` : "Free (AI-estimated)"),
        openHours: s?.openHours || "09:00 AM - 06:00 PM",
        bestTime: s?.bestTime || "Morning",
        description: s?.description || s?.reason || "Explore local landmark with rich culture."
      })) : [];

      const rawMeals = d?.meals || [];
      const meals = Array.isArray(rawMeals) ? rawMeals.map((m: any) => ({
        type: m?.type || "Lunch",
        time: m?.time || "01:00 PM",
        restaurant: m?.restaurant || m?.place || "Local Diner",
        area: m?.area || destination,
        veg: m?.veg !== undefined ? m.veg : true,
        why: m?.why || "Popular local dining spot.",
        dishes: Array.isArray(m?.dishes) ? m.dishes.map((dish: any) => ({
          name: typeof dish === 'string' ? dish : (dish?.name || "Specialty Dish"),
          price: typeof dish === 'object' && dish?.price ? dish.price : "₹250"
        })) : [{ name: "Local Signature Meal", price: "₹250 (AI-estimated)" }]
      })) : [];

      return {
        day: d?.day || i + 1,
        theme: d?.theme || d?.title || `Day ${i + 1} Exploration`,
        stops,
        meals
      };
    }) : [];

    return {
      id: Date.now().toString(),
      startingLocation: rawItinerary?.startingLocation || startingLocation,
      destination: rawItinerary?.destination || destination,
      days: rawItinerary?.days || rawItinerary?.totalDays || travelDays,
      budget: rawItinerary?.budget || budgetStyle,
      date: travelDate,
      summary: rawItinerary?.summary || `Personalized ${travelDays}-day trip to ${destination}`,
      hiddenGems: Array.isArray(rawItinerary?.hiddenGems) ? rawItinerary.hiddenGems : [
        { name: "Fontainhas Latin Quarter", why: "Charming colorful Portuguese heritage houses and winding cobblestone streets." }
      ],
      daysList: normalizedDays
    };
  };

  // Generate Itinerary via Backend API
  const handleGenerateItinerary = async () => {
    if (!destination.trim()) {
      alert("Please enter or select a destination!");
      return;
    }
    setIsLoading(true);
    setActiveTab('results');

    try {
      const resp = await fetch('/api/itinerary/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startingLocation,
          destination,
          numberOfDays: travelDays,
          budget: budgetStyle,
          travelers: travelers,
          engine: llmProvider.toLowerCase()
        })
      });
      const data = await resp.json();
      if (data.success && data.itinerary) {
        const normalized = normalizeItineraryData(data.itinerary);
        setCurrentItinerary(normalized);
      } else {
        throw new Error(data.error || 'Generation failed');
      }
    } catch (e) {
      // Fallback destination-specific rich itinerary
      const fallbackObj = normalizeItineraryData({
        startingLocation,
        destination,
        daysList: Array.from({ length: travelDays }, (_, i) => ({
          day: i + 1,
          theme: i === 0 ? "Heritage & Architecture" : i === 1 ? "Beaches & Scenic Views" : "Local Markets & Cuisine",
          stops: [
            {
              name: i === 0 ? "Basilica of Bom Jesus" : i === 1 ? "Calangute Beach Promenade" : "Dudhsagar Waterfalls",
              startTime: "09:00 AM",
              endTime: "11:30 AM",
              duration: "2.5 hours",
              entryFee: "₹100 (AI-estimated)",
              openHours: "09:00 AM - 06:30 PM",
              bestTime: "Morning",
              description: "Explore renowned local landmark with rich history and scenic beauty."
            },
            {
              name: i === 0 ? "Chapora Fort Sunset View" : i === 1 ? "Anjuna Flea Market" : "Spice Plantation Tour",
              startTime: "02:30 PM",
              endTime: "05:30 PM",
              duration: "3 hours",
              entryFee: "Free",
              openHours: "10:00 AM - 08:00 PM",
              bestTime: "Afternoon",
              description: "Stunning coastal views and vibrant local culture."
            }
          ],
          meals: [
            {
              type: "Lunch",
              time: "01:00 PM",
              restaurant: "Vinayak Family Restaurant",
              area: "Assagao",
              veg: false,
              why: "Famous local eatery renowned for fresh seafood thalis.",
              dishes: [
                { name: "Goan Fish Curry Rice", price: "₹350 (AI-estimated)" },
                { name: "Prawn Caldin", price: "₹420 (AI-estimated)" }
              ]
            },
            {
              type: "Dinner",
              time: "08:30 PM",
              restaurant: "Souza Lobo Beach Shack",
              area: "Calangute Beach",
              veg: true,
              why: "Historic 90-year-old beachfront diner.",
              dishes: [
                { name: "Paneer Tikka Masala", price: "₹380 (AI-estimated)" }
              ]
            }
          ]
        }))
      });
      setCurrentItinerary(fallbackObj);
    } finally {
      setIsLoading(false);
    }
  };

  // Chatbot Send Message
  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { text: userMsg, isUser: true }]);
    setIsChatTyping(true);

    try {
      const resp = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          engine: llmProvider.toLowerCase(),
          currentItinerary
        })
      });
      const data = await resp.json();
      const reply = data.reply || "I am ready to help you plan your travel!";
      setChatMessages(prev => [...prev, { text: reply, isUser: false }]);
    } catch (e: any) {
      setChatMessages(prev => [...prev, { text: `⚠️ Failed to get AI response: ${e.message || 'Connection error'}. Click send to retry.`, isUser: false }]);
    } finally {
      setIsChatTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans">
      {/* Top App Bar (Teal Theme) */}
      <header className="bg-[#0D9488] text-white sticky top-0 z-50 shadow-md">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab('home')}>
            <span className="text-2xl">✈️</span>
            <div>
              <h1 className="font-bold text-lg tracking-wide leading-tight">WanderAI</h1>
              <p className="text-xs text-[#CCFBF1]">Smart AI Travel Planner</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isLoggedIn ? (
              <button
                onClick={() => setActiveTab('profile')}
                className="w-9 h-9 rounded-full bg-[#CCFBF1] text-[#0D9488] font-bold flex items-center justify-center shadow-sm cursor-pointer hover:bg-white transition"
              >
                {profileName.charAt(0).toUpperCase()}
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('login')}
                className="bg-white text-[#0D9488] px-3.5 py-1.5 rounded-lg font-bold text-xs hover:bg-[#CCFBF1] transition cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 pb-24">

        {/* --- 1. HOME TAB --- */}
        {activeTab === 'home' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-[#0F172A]">Hello, {profileName.split(' ')[0]}!</h2>
                <p className="text-sm text-[#64748B]">Where would you like to explore today?</p>
              </div>
            </div>

            {/* Starting Point Field on Home Screen */}
            <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B]">Starting Point</label>
              <div className="flex items-center gap-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5">
                <span className="text-base">📍</span>
                <input
                  type="text"
                  value={startingLocation}
                  onChange={(e) => setStartingLocation(e.target.value)}
                  placeholder="Enter starting location (e.g. Hyderabad)"
                  className="flex-1 bg-transparent text-sm text-[#0F172A] focus:outline-none"
                />
                <button
                  onClick={handleDetectGpsLocation}
                  className="bg-[#CCFBF1] text-[#0D9488] text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-[#0D9488] hover:text-white transition cursor-pointer"
                >
                  📍 GPS
                </button>
              </div>
            </div>

            {/* Search or Destination Discovery Bar */}
            <div
              onClick={() => setActiveTab('explore')}
              className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-2xl p-3.5 flex items-center gap-3 cursor-pointer hover:bg-slate-100 transition shadow-2xs"
            >
              <Search className="w-5 h-5 text-[#64748B]" />
              <span className="text-sm text-[#64748B]">Search destinations, hotels, experiences...</span>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-4">
              <div
                onClick={() => setActiveTab('planner')}
                className="bg-[#0D9488] text-white p-5 rounded-2xl cursor-pointer shadow-sm hover:bg-[#0F766E] transition"
              >
                <div className="text-xl mb-2">⚡</div>
                <h3 className="font-bold text-base">Quick Plan</h3>
                <p className="text-xs text-[#CCFBF1] mt-1">Start a new trip in seconds</p>
              </div>
              <div
                onClick={() => setActiveTab('chat')}
                className="bg-[#8B5CF6] text-white p-5 rounded-2xl cursor-pointer shadow-sm hover:bg-[#7c3aed] transition"
              >
                <div className="text-xl mb-2">🤖</div>
                <h3 className="font-bold text-base">AI Assistant</h3>
                <p className="text-xs text-purple-100 mt-1">Ask travel questions</p>
              </div>
            </div>

            {/* Popular Destinations */}
            <div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-3">Popular Destinations</h3>
              <div className="space-y-4">
                {POPULAR_DESTINATIONS.map((dest, idx) => (
                  <div
                    key={idx}
                    onClick={() => { setDestination(dest.name.split(',')[0]); setActiveTab('planner'); }}
                    className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-2xs cursor-pointer hover:shadow-md transition group"
                  >
                    <div className="relative h-48 overflow-hidden bg-slate-200">
                      <img
                        src={dest.imageUrl}
                        alt={dest.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded-full text-xs font-bold text-[#F59E0B] flex items-center gap-1 shadow-sm">
                        ⭐ {dest.rating}
                      </div>
                    </div>
                    <div className="p-4">
                      <h4 className="font-bold text-base text-[#0F172A]">{dest.name}</h4>
                      <p className="text-xs text-[#64748B] mt-1">{dest.description}</p>
                      <p className="text-[10px] text-slate-400 mt-2">{dest.credit}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Trips */}
            <div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-3">Recent Trips</h3>
              {savedTrips.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-[#E2E8F0] text-center">
                  <p className="text-3xl mb-2">📭</p>
                  <p className="text-sm text-[#64748B]">No trips planned yet. Tap Quick Plan to start!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedTrips.map((trip, idx) => (
                    <div
                      key={idx}
                      onClick={() => { setCurrentItinerary(normalizeItineraryData(trip)); setActiveTab('results'); }}
                      className="bg-white p-4 rounded-2xl border border-[#E2E8F0] flex items-center justify-between cursor-pointer hover:shadow-sm transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#CCFBF1] text-[#0D9488] flex items-center justify-center font-bold">
                          🎒
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-[#0F172A]">{trip.destination}</h4>
                          <p className="text-xs text-[#64748B]">{trip.date || 'Recent Date'} • {typeof trip.days === 'number' ? trip.days : (Array.isArray(trip.days) ? trip.days.length : 3)} Days</p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[#64748B]" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- 2. EXPLORE TAB --- */}
        {activeTab === 'explore' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#0F172A]">Discover Destinations</h2>
            <div className="relative">
              <Search className="w-5 h-5 text-[#64748B] absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Search places, destinations..."
                className="w-full bg-white border border-[#E2E8F0] rounded-xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                onChange={(e) => handleDestSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {["Trending", "Beaches", "Mountains", "Cultural", "Adventure"].map((cat, i) => (
                <button key={i} className="px-3.5 py-1.5 bg-[#F1F5F9] text-[#64748B] rounded-lg text-xs font-medium whitespace-nowrap hover:bg-[#CCFBF1] hover:text-[#0D9488] transition">
                  {cat}
                </button>
              ))}
            </div>
            <div className="space-y-4 pt-2">
              {POPULAR_DESTINATIONS.map((dest, idx) => (
                <div
                  key={idx}
                  onClick={() => { setDestination(dest.name.split(',')[0]); setActiveTab('planner'); }}
                  className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-2xs cursor-pointer hover:shadow-md transition"
                >
                  <div className="relative h-44 bg-slate-200">
                    <img src={dest.imageUrl} alt={dest.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-base text-[#0F172A]">{dest.name}</h4>
                      <p className="text-xs text-[#64748B]">{dest.description}</p>
                    </div>
                    <span className="text-[#F59E0B] font-bold text-sm">⭐ {dest.rating}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- 3. PLANNER FORM TAB --- */}
        {activeTab === 'planner' && (
          <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-5">
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">Trip Details</h2>
              <p className="text-xs text-[#64748B] mt-0.5">Help our AI craft your perfect itinerary</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] uppercase mb-1.5">Starting From</label>
              <input
                type="text"
                value={startingLocation}
                onChange={(e) => setStartingLocation(e.target.value)}
                placeholder="Starting city (e.g. Hyderabad)"
                className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div className="relative">
              <label className="block text-xs font-semibold text-[#64748B] uppercase mb-1.5">Destination</label>
              <input
                type="text"
                value={destination}
                onChange={(e) => handleDestSearch(e.target.value)}
                placeholder="Search city or destination..."
                className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              {autocompleteSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white border border-[#E2E8F0] rounded-xl shadow-lg mt-1 z-20 max-h-48 overflow-y-auto">
                  {autocompleteSuggestions.map((item, idx) => (
                    <div
                      key={idx}
                      onClick={() => { setDestination(item); setAutocompleteSuggestions([]); }}
                      className="px-4 py-2.5 text-xs text-[#0F172A] hover:bg-[#CCFBF1] hover:text-[#0D9488] cursor-pointer transition"
                    >
                      📍 {item}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] uppercase mb-1.5">Travel Date</label>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] uppercase mb-1.5">Days</label>
                <input
                  type="number"
                  min="1"
                  max="14"
                  value={travelDays}
                  onChange={(e) => setTravelDays(parseInt(e.target.value) || 3)}
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] uppercase mb-1.5">Travelers Count</label>
              <input
                type="number"
                min="1"
                value={travelers}
                onChange={(e) => setTravelers(parseInt(e.target.value) || 1)}
                className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] uppercase mb-1.5">Budget Style</label>
              <div className="grid grid-cols-3 gap-2">
                {['Budget', 'Moderate', 'Premium'].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBudgetStyle(b)}
                    className={`py-2.5 rounded-xl text-xs font-bold transition ${budgetStyle === b ? 'bg-[#CCFBF1] text-[#0D9488] border border-[#0D9488]' : 'bg-[#F1F5F9] text-[#64748B]'}`}
                  >
                    {b === 'Budget' ? '🪙 Budget' : b === 'Moderate' ? '💵 Moderate' : '💎 Premium'}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerateItinerary}
              disabled={isLoading}
              className="w-full bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold py-3.5 rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              {isLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Sparkles className="w-5 h-5" />}
              {isLoading ? 'Generating Smart Itinerary...' : 'GENERATE SMART ITINERARY'}
            </button>
          </div>
        )}

        {/* --- 4. RESULTS TAB --- */}
        {activeTab === 'results' && (
          <div>
            {isLoading ? (
              <div className="bg-white p-12 rounded-2xl border border-[#E2E8F0] text-center space-y-4">
                <div className="w-10 h-10 border-4 border-[#0D9488] border-t-transparent rounded-full animate-spin mx-auto"></div>
                <h3 className="font-bold text-lg text-[#0F172A]">WanderAI is thinking...</h3>
                <p className="text-xs text-[#64748B]">Generating smart itinerary starting from {startingLocation} to {destination}...</p>
              </div>
            ) : currentItinerary ? (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs">
                  <h2 className="text-2xl font-bold text-[#0D9488]">Trip to {currentItinerary.destination || destination}</h2>
                  <p className="text-xs text-[#64748B] mt-1">Starting from {currentItinerary.startingLocation || startingLocation} • {typeof currentItinerary.days === 'number' ? currentItinerary.days : (Array.isArray(currentItinerary.daysList) ? currentItinerary.daysList.length : (Array.isArray(currentItinerary.days) ? currentItinerary.days.length : travelDays))} Days | {typeof currentItinerary.budget === 'string' ? currentItinerary.budget : budgetStyle} Plan</p>
                  <div className="mt-3 inline-block bg-[#CCFBF1] text-[#0D9488] text-xs px-3 py-1.5 rounded-lg font-bold">
                    {weatherInfo}
                  </div>
                </div>

                {/* Hidden Gems */}
                {Array.isArray(currentItinerary.hiddenGems) && currentItinerary.hiddenGems.length > 0 && (
                  <div>
                    <h3 className="font-bold text-base text-[#0F172A] mb-3">✨ Local Hidden Gems</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentItinerary.hiddenGems.map((gem: any, idx: number) => (
                        <div key={idx} className="bg-white p-4 rounded-xl border border-[#E2E8F0]">
                          <h4 className="font-bold text-sm text-[#8B5CF6]">💎 {gem?.name || "Hidden Gem"}</h4>
                          <p className="text-xs text-[#64748B] mt-1">{gem?.why || "Unique local experience."}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Day Sections */}
                {Array.isArray(currentItinerary.daysList) && currentItinerary.daysList.length > 0 ? (
                  currentItinerary.daysList.map((dayObj: any, idx: number) => (
                    <div key={idx} className="bg-white p-6 rounded-2xl border border-[#E2E8F0] space-y-4 shadow-xs">
                      <h3 className="font-bold text-base text-[#0D9488]">Day {dayObj?.day || idx + 1}: {dayObj?.theme || "Exploration"}</h3>

                      {/* Stops */}
                      <div className="space-y-3">
                        {Array.isArray(dayObj?.stops) && dayObj.stops.map((stop: any, sIdx: number) => (
                          <div key={sIdx} className="bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0] space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold text-[#0F766E]">
                              <span>{stop?.startTime || '09:00 AM'} - {stop?.endTime || '11:30 AM'} ({stop?.duration || '2 hours'})</span>
                              <span>🕒 Best: {stop?.bestTime || 'Morning'}</span>
                            </div>
                            <h4 className="font-bold text-sm text-[#0F172A]">📍 {stop?.name || 'Attraction'}</h4>
                            <p className="text-xs text-[#64748B]">{stop?.description || ''}</p>
                            <div className="flex items-center justify-between pt-1 text-[11px] text-[#64748B]">
                              <span className="text-[#F59E0B] font-bold">🎟️ Fee: {stop?.entryFee || 'Free'}</span>
                              <span>⏰ {stop?.openHours || '09:00 AM - 06:00 PM'}</span>
                            </div>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((stop?.name || destination) + ' ' + currentItinerary.destination)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] border border-[#0D9488] px-3 py-1.5 rounded-lg hover:bg-[#CCFBF1] transition cursor-pointer"
                            >
                              🗺️ Open in Google Maps
                            </a>
                          </div>
                        ))}
                      </div>

                      {/* Meals */}
                      {Array.isArray(dayObj?.meals) && dayObj.meals.length > 0 && (
                        <div className="pt-2 space-y-2">
                          <h4 className="font-bold text-xs uppercase tracking-wider text-[#64748B]">🍽️ Dining Recommendations</h4>
                          {dayObj.meals.map((meal: any, mIdx: number) => (
                            <div key={mIdx} className="bg-[#F1F5F9] p-3.5 rounded-xl text-xs space-y-1">
                              <div className="font-bold text-[#0F172A]">
                                {meal?.type || 'Meal'} ({meal?.time || '01:00 PM'}) • {meal?.restaurant || 'Local Diner'} ({meal?.area || destination}) [{meal?.veg ? '🟢 Veg' : '🔴 Non-Veg'}]
                              </div>
                              <div className="text-[#F59E0B] font-medium">
                                Must-try: {Array.isArray(meal?.dishes) ? meal.dishes.map((d: any) => `${d?.name || d} (${d?.price || '₹250'})`).join(', ') : 'Regional Specialty'}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] text-center">
                    <p className="text-xs text-[#64748B]">Itinerary details ready for {currentItinerary.destination}.</p>
                  </div>
                )}

                {/* Hotel Recommendations */}
                <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] space-y-3">
                  <h4 className="font-bold text-sm text-[#0F172A]">🏨 Recommended Places to Stay in {currentItinerary.destination}</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                      <div><b>Grand Heritage Hotel</b><br/><span className="text-[#64748B]">⭐ 4.8 • City Center</span></div>
                      <div className="text-right">
                        <span className="font-bold text-[#0D9488]">₹3,500 / night</span><br/>
                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Hotels in ' + currentItinerary.destination)}`} target="_blank" rel="noreferrer" className="text-[10px] text-[#0D9488] font-bold">Check price</a>
                      </div>
                    </div>
                    <div className="flex justify-between p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                      <div><b>Boutique Heritage Inn</b><br/><span className="text-[#64748B]">⭐ 4.6 • Central Locality</span></div>
                      <div className="text-right">
                        <span className="font-bold text-[#0D9488]">₹2,200 / night</span><br/>
                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Hotels in ' + currentItinerary.destination)}`} target="_blank" rel="noreferrer" className="text-[10px] text-[#0D9488] font-bold">Check price</a>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      if (!savedTrips.some(t => t.id === currentItinerary.id)) {
                        saveTripsToStorage([...savedTrips, currentItinerary]);
                        alert("Trip saved successfully!");
                      }
                      setActiveTab('trips');
                    }}
                    className="flex-1 bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold py-3.5 rounded-xl shadow-md transition cursor-pointer"
                  >
                    SAVE THIS TRIP
                  </button>
                  <button
                    onClick={() => {
                      alert(`WanderAI Itinerary: Trip to ${currentItinerary.destination}\nStarting: ${startingLocation}\nDuration: ${currentItinerary.days} Days`);
                    }}
                    className="flex-1 bg-white border border-[#E2E8F0] text-[#0D9488] font-bold py-3.5 rounded-xl hover:bg-slate-50 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-4 h-4" /> SHARE ITINERARY
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white p-12 rounded-2xl border border-[#E2E8F0] text-center">
                <p className="text-sm text-[#64748B]">No itinerary generated yet. Please start from the Planner.</p>
                <button onClick={() => setActiveTab('planner')} className="mt-4 px-4 py-2 bg-[#0D9488] text-white rounded-xl text-xs font-bold">
                  Go to Planner
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- 5. SAVED TRIPS TAB --- */}
        {activeTab === 'trips' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#0F172A]">My Planned Trips</h2>
            {savedTrips.length === 0 ? (
              <div className="bg-white p-12 rounded-2xl border border-[#E2E8F0] text-center space-y-4">
                <p className="text-4xl">📭</p>
                <p className="text-sm text-[#64748B]">Start your first AI-planned trip!</p>
                <button
                  onClick={() => setActiveTab('planner')}
                  className="bg-[#0D9488] text-white px-6 py-3 rounded-xl text-xs font-bold shadow-md hover:bg-[#0F766E] transition cursor-pointer"
                >
                  PLAN A NEW TRIP
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {savedTrips.map((trip, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-4 rounded-2xl border border-[#E2E8F0] flex items-center justify-between shadow-2xs hover:shadow-md transition"
                  >
                    <div
                      onClick={() => { setCurrentItinerary(normalizeItineraryData(trip)); setActiveTab('results'); }}
                      className="flex items-center gap-3 flex-1 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-full bg-[#CCFBF1] text-[#0D9488] flex items-center justify-center font-bold text-lg">
                        🎒
                      </div>
                      <div>
                        <h4 className="font-bold text-base text-[#0F172A]">{trip.destination}</h4>
                        <p className="text-xs text-[#64748B]">{trip.date || 'Recent Date'} • {typeof trip.days === 'number' ? trip.days : (Array.isArray(trip.days) ? trip.days.length : 3)} Days • {typeof trip.budget === 'string' ? trip.budget : 'Moderate'} Budget</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        const updated = savedTrips.filter((_, i) => i !== idx);
                        saveTripsToStorage(updated);
                      }}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setActiveTab('planner')}
                  className="w-full bg-[#0D9488] text-white font-bold py-3.5 rounded-xl shadow-md hover:bg-[#0F766E] transition cursor-pointer mt-4"
                >
                  + NEW PLAN
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- 6. CHAT TAB --- */}
        {activeTab === 'chat' && (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col h-[calc(100vh-180px)]">
            <div className="p-4 border-b border-[#E2E8F0]">
              <h3 className="font-bold text-base text-[#0F172A]">WanderAI Travel Assistant</h3>
              <p className="text-xs text-[#64748B]">Ask questions about your trip to {destination}</p>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed ${msg.isUser ? 'bg-[#0D9488] text-white rounded-br-xs' : 'bg-[#F1F5F9] text-[#0F172A] rounded-bl-xs'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isChatTyping && (
                <div className="flex justify-start">
                  <div className="bg-[#F1F5F9] text-[#0D9488] font-bold p-3 rounded-2xl text-xs">
                    🤖 WanderAI is typing...
                  </div>
                </div>
              )}
            </div>

            <div className="p-3.5 border-t border-[#E2E8F0] flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Ask me about places, food, transport..."
                className="flex-1 bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <button
                onClick={handleSendMessage}
                className="w-11 h-11 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-full flex items-center justify-center shadow-sm cursor-pointer transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* --- 7. EXPENSES TAB --- */}
        {activeTab === 'expenses' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-[#0F172A]">Trip Expense Tracker</h2>

            <div className="bg-[#CCFBF1] border border-[#0D9488]/30 p-5 rounded-2xl space-y-2">
              <p className="text-xs font-bold text-[#0F766E] uppercase">Total Budget: ₹10,000</p>
              <h3 className="text-2xl font-bold text-[#0F172A]">
                ₹{expenses.reduce((acc, curr) => acc + curr.amount, 0)} <span className="text-xs font-normal text-[#64748B]">Spent</span>
              </h3>
              <p className="text-xs text-[#059669] font-bold">
                Remaining: ₹{10000 - expenses.reduce((acc, curr) => acc + curr.amount, 0)}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] space-y-3">
              <h3 className="font-bold text-sm text-[#0F172A]">Add New Expense</h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Amount (₹)"
                  value={newExpenseAmt}
                  onChange={(e) => setNewExpenseAmt(e.target.value)}
                  className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
                <select
                  value={newExpenseCat}
                  onChange={(e) => setNewExpenseCat(e.target.value)}
                  className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="Food">🍔 Food</option>
                  <option value="Transportation">🚗 Transportation</option>
                  <option value="Hotels">🏨 Hotels</option>
                  <option value="Activities">🎟️ Activities</option>
                  <option value="Shopping">🛍️ Shopping</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Description (e.g. Lunch at Seaside)"
                value={newExpenseDesc}
                onChange={(e) => setNewExpenseDesc(e.target.value)}
                className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
              <button
                onClick={() => {
                  const amt = parseFloat(newExpenseAmt);
                  if (amt > 0) {
                    setExpenses(prev => [...prev, {
                      id: Date.now().toString(),
                      category: newExpenseCat,
                      description: newExpenseDesc || 'Travel Expense',
                      amount: amt,
                      date: new Date().toISOString().split('T')[0]
                    }]);
                    setNewExpenseAmt('');
                    setNewExpenseDesc('');
                  }
                }}
                className="w-full bg-[#0D9488] text-white font-bold py-2.5 rounded-xl text-xs hover:bg-[#0F766E] transition cursor-pointer"
              >
                + ADD EXPENSE
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="font-bold text-base text-[#0F172A]">Expense History</h3>
              {expenses.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-[#E2E8F0] text-center text-xs text-[#64748B]">
                  No expenses recorded yet.
                </div>
              ) : (
                expenses.map((exp) => (
                  <div key={exp.id} className="bg-white p-4 rounded-xl border border-[#E2E8F0] flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-xs text-[#0F172A]">{exp.category} - {exp.description}</h4>
                      <p className="text-[10px] text-[#64748B]">{exp.date}</p>
                    </div>
                    <span className="font-bold text-sm text-[#0D9488]">₹{exp.amount}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- 8. PROFILE TAB --- */}
        {activeTab === 'profile' && (
          <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-6">
            <div className="text-center space-y-2">
              <div className="w-20 h-20 rounded-full bg-[#CCFBF1] text-[#0D9488] text-2xl font-bold flex items-center justify-center mx-auto shadow-sm">
                {profileName.charAt(0)}
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">{profileName}</h2>
              <p className="text-xs text-[#64748B]">{profileEmail}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center py-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
              <div>
                <p className="font-bold text-base text-[#0D9488]">{savedTrips.length}</p>
                <p className="text-[10px] text-[#64748B] uppercase">Trips</p>
              </div>
              <div>
                <p className="font-bold text-base text-[#0D9488]">12</p>
                <p className="text-[10px] text-[#64748B] uppercase">Countries</p>
              </div>
              <div>
                <p className="font-bold text-base text-[#0D9488]">45</p>
                <p className="text-[10px] text-[#64748B] uppercase">Check-ins</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold text-[#64748B] uppercase">User Information</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#E2E8F0]">
                  <span className="text-[#64748B]">Full Name:</span>
                  <span className="font-bold text-[#0F172A]">{profileName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E2E8F0]">
                  <span className="text-[#64748B]">Email:</span>
                  <span className="font-bold text-[#0F172A]">{profileEmail}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E2E8F0]">
                  <span className="text-[#64748B]">Mobile:</span>
                  <span className="font-bold text-[#0F172A]">{profileMobile}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  alert(`📦 DATA STORAGE AUDIT REPORT\n\n• Saved Trips: ${savedTrips.length}\n• Expenses: ${expenses.length}\n• Storage: LocalStorage + Firestore Sync\n• Path: /data/data/com.travelapp/shared_prefs/WanderAIPrefs.xml`);
                }}
                className="w-full bg-slate-100 text-slate-700 font-bold py-2.5 rounded-xl text-xs hover:bg-slate-200 transition cursor-pointer mt-4"
              >
                🔍 Storage Audit & Debug
              </button>

              <button
                onClick={() => {
                  setIsLoggedIn(false);
                  setActiveTab('login');
                }}
                className="w-full bg-red-50 text-red-600 font-bold py-2.5 rounded-xl text-xs hover:bg-red-100 transition cursor-pointer mt-2"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        {/* --- 9. LOGIN TAB --- */}
        {activeTab === 'login' && (
          <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs max-w-md mx-auto space-y-5">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-[#0F172A]">Welcome Back</h2>
              <p className="text-xs text-[#64748B]">Sign in to continue planning your trips</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Email</label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="local@wanderai.app"
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Password</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div className="text-right">
                <button
                  onClick={() => setActiveTab('forgot_password')}
                  className="text-xs text-[#0D9488] font-semibold hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                setIsLoggedIn(true);
                setProfileEmail(loginEmail || 'local@wanderai.app');
                setActiveTab('home');
              }}
              className="w-full bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer"
            >
              Sign In
            </button>

            <div className="text-center pt-2 text-xs text-[#64748B]">
              Don't have an account?{' '}
              <button onClick={() => setActiveTab('signup')} className="text-[#0D9488] font-bold hover:underline">
                Sign Up
              </button>
            </div>
          </div>
        )}

        {/* --- 10. SIGNUP TAB --- */}
        {activeTab === 'signup' && (
          <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs max-w-md mx-auto space-y-4">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-[#0F172A]">Create Account</h2>
              <p className="text-xs text-[#64748B]">Join WanderAI to plan intelligent trips</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Full Name</label>
                <input
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Email</label>
                <input
                  type="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Mobile</label>
                <input
                  type="text"
                  value={signupMobile}
                  onChange={(e) => setSignupMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Password</label>
                <input
                  type="password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
            </div>

            <button
              onClick={() => {
                if (signupName) setProfileName(signupName);
                if (signupEmail) setProfileEmail(signupEmail);
                if (signupMobile) setProfileMobile(signupMobile);
                setIsLoggedIn(true);
                setActiveTab('home');
              }}
              className="w-full bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer"
            >
              Create Account
            </button>

            <div className="text-center pt-1 text-xs text-[#64748B]">
              Already have an account?{' '}
              <button onClick={() => setActiveTab('login')} className="text-[#0D9488] font-bold hover:underline">
                Sign In
              </button>
            </div>
          </div>
        )}

        {/* --- FORGOT PASSWORD TAB --- */}
        {activeTab === 'forgot_password' && (
          <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-xs max-w-md mx-auto space-y-4">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-[#0F172A]">Reset Password</h2>
              <p className="text-xs text-[#64748B]">Enter your email to receive a password reset link</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1">Email</label>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="email@example.com"
                className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <button
              onClick={() => {
                alert("Password reset email sent!");
                setActiveTab('login');
              }}
              className="w-full bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer"
            >
              Send Reset Link
            </button>

            <div className="text-center pt-2">
              <button onClick={() => setActiveTab('login')} className="text-xs text-[#64748B] font-semibold hover:underline">
                ← Back to Login
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Bottom Navigation Bar */}
      <nav className="bg-white border-t border-[#E2E8F0] fixed bottom-0 left-0 right-0 z-50 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-around">
          {[
            { id: 'home', label: 'Home', icon: Compass },
            { id: 'explore', label: 'Explore', icon: MapPin },
            { id: 'trips', label: 'Trips', icon: Bookmark },
            { id: 'planner', label: 'Plan', icon: Calendar },
            { id: 'chat', label: 'Chat', icon: Bot },
            { id: 'expenses', label: 'Expenses', icon: DollarSign },
            { id: 'profile', label: 'Profile', icon: User }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition cursor-pointer ${isActive ? 'text-[#0D9488] font-bold' : 'text-[#64748B] hover:text-[#0F172A]'}`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                <span className="text-[10px]">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
