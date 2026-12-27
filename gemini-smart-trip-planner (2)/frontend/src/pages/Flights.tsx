import React, { useState } from 'react';
import { Plane } from 'lucide-react';

export default function Flights({ itinerary }: { itinerary: any }) {
  const [flights, setFlights] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const searchFlights = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const origin = itinerary?.startingLocation || 'BLR';
      const dest = itinerary?.destination || 'GOI';
      const res = await fetch(`/api/tickets/search?origin=${origin}&destination=${dest}&date=2026-08-20`);
      const data = await res.json();
      if (data.success) {
        setFlights(data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Flight Availability Search</h2>
          <p className="text-sm text-gray-500">Live ticket options matching your itinerary routes via commercial airlines.</p>
        </div>
        <button
          onClick={searchFlights}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow"
        >
          Search Flights
        </button>
      </div>

      {loading && <p className="text-gray-500 text-center py-4">Searching live flight offers...</p>}

      <div className="space-y-3">
        {flights.map((flight, idx) => (
          <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                <Plane className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-gray-800">{flight.airline || 'Air India'}</h4>
                <p className="text-xs text-gray-400">Duration: {flight.duration || '2h 15m'} · {flight.stops || 0} stops</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-black text-slate-900">₹{flight.priceInr || flight.price || '4,500'}</span>
              <p className="text-[10px] text-emerald-600 font-semibold block">Instant Booking Available</p>
            </div>
          </div>
        ))}

        {searched && !loading && flights.length === 0 && (
          <p className="text-gray-500 text-center text-sm py-6">Live flight search is currently unavailable.</p>
        )}
      </div>
    </div>
  );
}
