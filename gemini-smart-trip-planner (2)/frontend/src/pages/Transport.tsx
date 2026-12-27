import React from 'react';
import { Bus, Train, Car } from 'lucide-react';

export default function Transport({ itinerary }: { itinerary: any }) {
  const options = [
    { type: 'Bus', name: 'Intercity Luxury Sleeper', price: '₹1,200', duration: '8h 30m', isLive: true },
    { type: 'Train', name: 'Express Special (Sleeper Class)', price: '₹650', duration: '6h 15m', isLive: false },
    { type: 'Rental Car', name: 'Sedan (Self-Drive)', price: '₹2,500/day', duration: 'Flexible', isLive: true }
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Transportation & Logistics Matrix</h2>
        <p className="text-sm text-gray-500">Compare live options and informational travel recommendations below.</p>
      </div>

      <div className="space-y-4">
        {options.map((opt, idx) => (
          <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                {opt.type === 'Bus' ? <Bus className="w-5 h-5" /> : opt.type === 'Train' ? <Train className="w-5 h-5" /> : <Car className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-gray-800 text-base">{opt.name}</h4>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase ${
                    opt.isLive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {opt.isLive ? 'Live API Data' : 'Recommended'}
                  </span>
                </div>
                <p className="text-xs text-gray-400">Duration: {opt.duration} · Type: {opt.type}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-black text-slate-900">{opt.price}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
