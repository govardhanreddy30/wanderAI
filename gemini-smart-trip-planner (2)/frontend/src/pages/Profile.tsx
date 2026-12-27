import React from 'react';
import { User, LogOut, Shield } from 'lucide-react';

interface ProfileProps {
  user: any;
  handleLogout: () => void;
}

export default function Profile({ user, handleLogout }: ProfileProps) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">User Account Settings</h2>
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xl">
            {user?.email?.[0].toUpperCase() || 'U'}
          </div>
          <div>
            <h4 className="font-bold text-gray-800 text-lg">{user?.email || 'Guest Traveler'}</h4>
            <span className="text-xs text-gray-400 font-medium font-mono">User ID: {user?.uid || 'anonymous'}</span>
          </div>
        </div>

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Firebase Local Authentication Profile Verified</span>
          </div>
          <p className="text-xs text-gray-500">
            All user authentication tokens and travel logs data matrices are strictly preserved under active Firestore security rules blocks.
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="w-full py-2.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold rounded-xl transition-all flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" /> Sign Out Account
        </button>
      </div>
    </div>
  );
}
