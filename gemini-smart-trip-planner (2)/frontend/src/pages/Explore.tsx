import React, { useState } from 'react';
import { Search, MapPin } from 'lucide-react';

export default function Explore() {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    setLoading(true);
    try {
      const res = await fetch('/api/grounding/maps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      const data = await res.json();
      if (data.success) {
        setPlaces(data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Explore Nearby Attractions</h2>
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search restaurants, parks, hotels..."
          className="flex-1 px-4 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl flex items-center gap-2">
          <Search className="w-4 h-4" /> Search
        </button>
      </form>

      {loading && <p className="text-gray-500 text-center">Loading places...</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {places.map((place, idx) => (
          <div key={idx} className="bg-white p-4 rounded-xl shadow-xs border border-gray-100 flex gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-gray-800">{place.name}</h4>
              <p className="text-xs text-gray-500 mt-0.5">{place.formatted_address || place.address}</p>
            </div>
          </div>
        ))}
        {!loading && places.length === 0 && (
          <p className="text-gray-500 text-sm col-span-2 text-center py-8">No live place data fetched yet.</p>
        )}
      </div>
    </div>
  );
}
