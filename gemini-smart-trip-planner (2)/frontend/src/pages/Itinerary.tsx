import React from 'react';

interface ItineraryProps {
  itinerary: any;
  setPage: (p: string) => void;
}

export default function Itinerary({ itinerary, setPage }: ItineraryProps) {
  if (!itinerary) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">No itinerary active. Please use the Planner first.</p>
        <button onClick={() => setPage('planner')} className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl">
          Go to Planner
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Trip to {itinerary.destination}</h1>
        <p className="text-gray-600">{itinerary.summary}</p>
      </div>

      <div className="space-y-4">
        {itinerary.days?.map((day: any) => (
          <div key={day.day} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-3">
            <h3 className="text-lg font-bold text-indigo-700">Day {day.day}</h3>
            <div className="space-y-3">
              {day.activities?.map((act: any, idx: number) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded mr-2">
                      {act.time}
                    </span>
                    <span className="font-semibold text-gray-800">{act.place}</span>
                    <p className="text-xs text-gray-500 mt-1">{act.reason}</p>
                  </div>
                  <span className="text-xs font-bold text-gray-600">₹{act.estimatedCost}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-900 mb-3">Estimated Budget Breakdown</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold text-gray-600">
          <div className="p-3 bg-gray-50 rounded-xl">Transport: ₹{itinerary.estimatedBudget?.transport}</div>
          <div className="p-3 bg-gray-50 rounded-xl">Hotel: ₹{itinerary.estimatedBudget?.hotel}</div>
          <div className="p-3 bg-gray-50 rounded-xl">Food: ₹{itinerary.estimatedBudget?.food}</div>
          <div className="p-3 bg-gray-50 rounded-xl">Activities: ₹{itinerary.estimatedBudget?.activities}</div>
        </div>
      </div>
    </div>
  );
}
