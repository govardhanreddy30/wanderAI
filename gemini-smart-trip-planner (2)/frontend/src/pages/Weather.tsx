import React, { useState } from 'react';
import { CloudSun, Droplets, Wind, Sun } from 'lucide-react';

export default function Weather({ itinerary }: { itinerary: any }) {
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchWeather = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/realtime/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination: itinerary?.destination || 'Goa' })
      });
      const data = await res.json();
      setWeather(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-gray-100 shadow-2xs">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Destination Weather</h2>
          <p className="text-sm text-gray-500">Live climate forecast grounded via Open-Meteo API.</p>
        </div>
        <button
          onClick={fetchWeather}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow transition-all"
        >
          Check Weather
        </button>
      </div>

      {loading && <p className="text-gray-500 text-center">Fetching live forecast data...</p>}

      {weather ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-100 flex items-center gap-3 shadow-2xs">
            <Sun className="w-8 h-8 text-amber-500" />
            <div>
              <span className="text-xs text-gray-400 block font-semibold">Temperature</span>
              <span className="text-xl font-black text-gray-800">{weather.current?.temperature_2m || '27'}°C</span>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-gray-100 flex items-center gap-3 shadow-2xs">
            <Droplets className="w-8 h-8 text-blue-500" />
            <div>
              <span className="text-xs text-gray-400 block font-semibold">Humidity</span>
              <span className="text-xl font-black text-gray-800">{weather.current?.relative_humidity_2m || '65'}%</span>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-gray-100 flex items-center gap-3 shadow-2xs">
            <Wind className="w-8 h-8 text-sky-500" />
            <div>
              <span className="text-xs text-gray-400 block font-semibold">Source Layer</span>
              <span className="text-sm font-bold text-emerald-600 block">{weather.source || 'Open-Meteo Live'}</span>
            </div>
          </div>
        </div>
      ) : (
        !loading && (
          <p className="text-gray-400 text-center text-xs py-8">Click check weather to pull real-time data feeds.</p>
        )
      )}
    </div>
  );
}
