import React from 'react';
import { Map as MapIcon, Navigation } from 'lucide-react';

export default function MapPage({ itinerary }: { itinerary: any }) {
  if (!itinerary) {
    return (
      <div className="p-8 text-center bg-white m-4 rounded-2xl shadow-sm border border-gray-100">
        <MapIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-gray-800">No Active Route</h3>
        <p className="text-gray-500 text-sm">Generate an itinerary first to view the interactive map.</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-64px)] p-4 flex flex-col space-y-4">
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Trip Route: {itinerary.destination}</h2>
          <p className="text-xs text-gray-500">Mapping attractions and logistics across {itinerary.totalDays || 3} days.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold">
          <Navigation className="w-3.5 h-3.5" />
          <span>OSRM Routing Active</span>
        </div>
      </div>

      <div className="flex-1 bg-gray-200 rounded-2xl relative overflow-hidden flex items-center justify-center">
        {/* MapLibre / OpenStreetMap would be initialized here */}
        <div className="text-center space-y-2">
          <MapIcon className="w-16 h-16 text-gray-400 mx-auto" />
          <p className="text-gray-600 font-semibold text-sm">Interactive Map Engine Loading...</p>
          <p className="text-xs text-gray-400">Rendering route from {itinerary.startingLocation} to {itinerary.destination}</p>
        </div>

        {/* Overlay markers simulation */}
        <div className="absolute top-10 left-10 p-2 bg-white rounded shadow-md border text-[10px] font-bold">Start: {itinerary.startingLocation}</div>
        <div className="absolute bottom-20 right-20 p-2 bg-indigo-600 text-white rounded shadow-md border text-[10px] font-bold">Goal: {itinerary.destination}</div>
      </div>
    </div>
  );
}
