import React, { useState, useEffect } from 'react';
import { Bookmark, Trash2, Calendar } from 'lucide-react';

export default function SavedTrips({ setPage, setItinerary }: { setPage: (p: string) => void, setItinerary: (i: any) => void }) {
  const [trips, setTrips] = useState<any[]>([]);

  useEffect(() => {
    const localTrips = localStorage.getItem('savedTrips');
    if (localTrips) {
      setTrips(JSON.parse(localTrips));
    } else {
      // Seed initial dummy trip data matching user account requirement
      const dummy = [
        {
          id: '1',
          destination: 'Goa',
          startDate: '2026-08-20',
          endDate: '2026-08-25',
          totalDays: 5,
          summary: 'A wonderful relaxing trip exploring beaches, local shacks, and rich heritage sites.',
          estimatedBudget: { transport: 5000, hotel: 4000, food: 2500, activities: 1000, localTransport: 1500, total: 14000 },
          days: [
            {
              day: 1,
              activities: [{ time: '09:00', place: 'Calangute Beach Walk', duration: 120, type: 'attraction', estimatedCost: 0, reason: 'Beautiful views' }]
            }
          ]
        }
      ];
      setTrips(dummy);
      localStorage.setItem('savedTrips', JSON.stringify(dummy));
    }
  }, []);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = trips.filter(t => t.id !== id);
    setTrips(updated);
    localStorage.setItem('savedTrips', JSON.stringify(updated));
  };

  const handleOpen = (trip: any) => {
    setItinerary(trip);
    setPage('itinerary');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Bookmark className="w-6 h-6 text-indigo-600" />
          <span>My Trips History Logs</span>
        </h2>
        <p className="text-sm text-gray-500">Persistently managed travel planner history logs archive.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {trips.map((trip) => (
          <div
            key={trip.id}
            onClick={() => handleOpen(trip)}
            className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-gray-800 text-lg">✈ {trip.destination}</h4>
                <button
                  onClick={(e) => handleDelete(trip.id, e)}
                  className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-500 line-clamp-2 mb-3">{trip.summary}</p>
            </div>
            <div className="flex items-center justify-between border-t pt-3 border-gray-50 text-[11px] font-semibold text-gray-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{trip.totalDays || 3} Days Plan</span>
              </span>
              <span className="text-indigo-600 font-bold">₹{(trip.estimatedBudget?.total || 12000).toLocaleString()}</span>
            </div>
          </div>
        ))}
        {trips.length === 0 && (
          <p className="text-gray-400 text-center py-12 col-span-2 text-xs">No persistently stored trip entries discovered.</p>
        )}
      </div>
    </div>
  );
}
