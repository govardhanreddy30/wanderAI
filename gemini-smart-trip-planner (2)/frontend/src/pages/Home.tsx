import React from 'react';

export default function Home({ setPage }: { setPage: (p: string) => void }) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 text-center space-y-6">
      <h1 className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">
        Local AI Travel Planner
      </h1>
      <p className="text-lg text-gray-600 max-w-2xl mx-auto">
        Plan your next perfect getaway with zero cloud APIs. Powered entirely by a locally installed Llama instance via Ollama.
      </p>
      <div className="pt-4 flex justify-center gap-4">
        <button
          onClick={() => setPage('planner')}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition-all"
        >
          Plan My Trip
        </button>
        <button
          onClick={() => setPage('saved')}
          className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-xl shadow transition-all"
        >
          View Saved Trips
        </button>
      </div>
    </div>
  );
}
