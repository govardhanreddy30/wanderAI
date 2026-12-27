import React, { useState } from 'react';

export default function TripPlanner({ setPage, setItinerary }: { setPage: (p: string) => void, setItinerary: (i: any) => void }) {
  const [formData, setFormData] = useState({
    startingLocation: '',
    destination: '',
    startDate: '',
    endDate: '',
    travelers: 1,
    budget: 50000,
    travelStyle: 'Adventure',
    interests: [] as string[]
  });
  const [loading, setLoading] = useState(false);

  const interestsList = ['Beaches', 'Adventure', 'Food', 'Shopping', 'History', 'Nature', 'Nightlife', 'Culture'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.success) {
        setItinerary(data.itinerary);
        setPage('itinerary');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate itinerary. Is Ollama running?');
    } finally {
      setLoading(false);
    }
  };

  const toggleInterest = (interest: string) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-600 font-medium">Local AI is planning your trip...</p>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-6">Plan Your Adventure</h2>
      <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">From</label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 border rounded-xl"
              value={formData.startingLocation}
              onChange={e => setFormData({ ...formData, startingLocation: e.target.value })}
              placeholder="e.g. Hyderabad"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Destination</label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 border rounded-xl"
              value={formData.destination}
              onChange={e => setFormData({ ...formData, destination: e.target.value })}
              placeholder="e.g. Goa"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              required
              className="w-full px-4 py-2 border rounded-xl"
              value={formData.startDate}
              onChange={e => setFormData({ ...formData, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              required
              className="w-full px-4 py-2 border rounded-xl"
              value={formData.endDate}
              onChange={e => setFormData({ ...formData, endDate: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Travelers</label>
            <input
              type="number"
              min="1"
              className="w-full px-4 py-2 border rounded-xl"
              value={formData.travelers}
              onChange={e => setFormData({ ...formData, travelers: parseInt(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Budget (₹)</label>
            <input
              type="number"
              className="w-full px-4 py-2 border rounded-xl"
              value={formData.budget}
              onChange={e => setFormData({ ...formData, budget: parseInt(e.target.value) })}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Interests</label>
          <div className="flex flex-wrap gap-2">
            {interestsList.map(interest => (
              <button
                key={interest}
                type="button"
                onClick={() => toggleInterest(interest)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  formData.interests.includes(interest)
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {interest}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition-all"
        >
          PLAN MY TRIP
        </button>
      </form>
    </div>
  );
}
