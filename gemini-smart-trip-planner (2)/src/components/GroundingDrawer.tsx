import React, { useState } from 'react';
import { 
  Globe, 
  MapPin, 
  ExternalLink, 
  RefreshCw, 
  Search, 
  Compass, 
  CheckCircle2, 
  Star, 
  Layers, 
  Sparkles,
  Navigation
} from 'lucide-react';

interface GroundingDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  destination: string;
}

export const GroundingDrawer: React.FC<GroundingDrawerProps> = ({
  isOpen,
  onClose,
  destination
}) => {
  const [activeMode, setActiveMode] = useState<'search' | 'maps'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [responseContent, setResponseContent] = useState<string | null>(null);
  const [groundingSources, setGroundingSources] = useState<Array<{ title?: string; uri?: string }>>([]);
  const [modelUsed, setModelUsed] = useState<string>("gemini-3.8-flash");

  if (!isOpen) return null;

  const handleFetchGrounding = async (mode: 'search' | 'maps', queryOverride?: string) => {
    setIsLoading(true);
    setResponseContent(null);
    setGroundingSources([]);

    const queryToUse = queryOverride || searchQuery;
    const endpoint = mode === 'search' ? '/api/grounding/search' : '/api/grounding/maps';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryToUse,
          destination: destination || "Bangalore",
          // Pass coordinates if maps mode
          latitude: 12.9716,
          longitude: 77.5946
        })
      });

      const data = await res.json();
      if (data.success) {
        setResponseContent(data.text);
        setGroundingSources(data.groundingSources || []);
        setModelUsed(data.modelUsed || "gemini-3.8-flash");
      } else {
        setResponseContent("Unable to retrieve grounded information at this time.");
      }
    } catch (e: any) {
      setResponseContent("Network error querying Grounding API.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-xs">
        {/* Header */}
        <div className="p-3.5 bg-gradient-to-r from-blue-700 via-indigo-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              {activeMode === 'search' ? <Globe className="w-4 h-4 text-emerald-300" /> : <MapPin className="w-4 h-4 text-amber-300" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">Google Grounding Verification</h3>
                <span className="px-1.5 py-0.2 bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 rounded text-[9px] font-mono">
                  gemini-3.8-flash
                </span>
              </div>
              <p className="text-[10px] text-blue-200">
                Live Google Search data & Google Maps place grounding
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-white font-bold text-[11px] cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Mode Selector */}
        <div className="p-2 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
          <button
            onClick={() => {
              setActiveMode('search');
              handleFetchGrounding('search');
            }}
            className={`flex-1 py-1.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'search'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Google Search Grounding</span>
          </button>

          <button
            onClick={() => {
              setActiveMode('maps');
              handleFetchGrounding('maps');
            }}
            className={`flex-1 py-1.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'maps'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Google Maps Grounding</span>
          </button>
        </div>

        {/* Query Input */}
        <div className="p-3 bg-white border-b border-slate-100 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeMode === 'search' ? `Ask latest news, events, festivals in ${destination}...` : `Find top rated cafes, venues, addresses in ${destination}...`}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            onClick={() => handleFetchGrounding(activeMode)}
            disabled={isLoading}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl flex items-center gap-1 text-xs cursor-pointer shadow-xs"
          >
            {isLoading ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Navigation className="w-3 h-3" />}
            <span>Query</span>
          </button>
        </div>

        {/* Grounded Response Body */}
        <div className="flex-1 p-3.5 overflow-y-auto space-y-4 bg-slate-50">
          {isLoading && (
            <div className="p-6 text-center space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
              <p className="font-bold text-slate-700 text-xs">
                Querying Google {activeMode === 'search' ? 'Search Live Web' : 'Maps Geospatial Data'} with gemini-3.8-flash...
              </p>
              <p className="text-[10px] text-slate-500">
                Grounding chunks and verifiable citations are being assembled
              </p>
            </div>
          )}

          {!isLoading && responseContent && (
            <div className="space-y-3">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                  <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    AI Grounded Output
                  </span>
                  <span className="text-[9px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                    Model: {modelUsed}
                  </span>
                </div>
                <div className="text-[11px] text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
                  {responseContent}
                </div>
              </div>

              {/* Grounding Citations / Links */}
              {groundingSources.length > 0 && (
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Extracted Grounding URLs & Citations ({groundingSources.length})
                    </h4>
                    <span className="text-[9px] text-slate-400">Official Links</span>
                  </div>

                  <div className="space-y-1.5">
                    {groundingSources.map((src, i) => (
                      <a
                        key={i}
                        href={src.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 text-indigo-700 font-medium transition-colors"
                      >
                        <span className="truncate max-w-[320px] text-[11px] font-semibold text-slate-800">
                          {src.title || src.uri}
                        </span>
                        <ExternalLink className="w-3 h-3 text-indigo-500 shrink-0 ml-1" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!isLoading && !responseContent && (
            <div className="p-8 text-center text-slate-400 space-y-2">
              <Compass className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-semibold text-xs text-slate-600">
                Click "Query" above to pull live {activeMode === 'search' ? 'Search data' : 'Maps places'} for {destination}
              </p>
              <button
                onClick={() => handleFetchGrounding(activeMode)}
                className="px-3 py-1.5 bg-indigo-600 text-white font-bold rounded-lg text-xs cursor-pointer hover:bg-indigo-700"
              >
                Fetch Live Verification Now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
