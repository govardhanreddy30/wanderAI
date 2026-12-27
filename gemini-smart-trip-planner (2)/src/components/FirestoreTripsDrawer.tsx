import React, { useState } from 'react';
import { 
  Database, 
  Trash2, 
  Calendar, 
  MapPin, 
  Clock, 
  ExternalLink, 
  CheckCircle2, 
  Share2, 
  LogIn, 
  LogOut, 
  User, 
  FolderHeart,
  BookmarkCheck,
  AlertCircle
} from 'lucide-react';
import { useAuth, SavedTripRecord } from '../context/AuthContext';
import { TripItinerary } from '../types/trip';

interface FirestoreTripsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadItinerary: (itinerary: TripItinerary) => void;
}

export const FirestoreTripsDrawer: React.FC<FirestoreTripsDrawerProps> = ({
  isOpen,
  onClose,
  onLoadItinerary,
}) => {
  const { currentUser, signInWithGoogle, signInWithDemoUser, logout, savedTrips, deleteSavedTrip } = useAuth();
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDelete = async (id: string) => {
    setIsDeleting(id);
    await deleteSavedTrip(id);
    setIsDeleting(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-xs">
        {/* Header */}
        <div className="p-3.5 bg-gradient-to-r from-emerald-700 via-teal-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Database className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">Cloud Firestore Persistent Trips</h3>
                <span className="px-1.5 py-0.2 bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 rounded text-[9px] font-mono">
                  Live DB
                </span>
              </div>
              <p className="text-[10px] text-emerald-100">
                Firebase Authentication & Cloud Firestore Database
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-white font-bold text-[11px] cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* User Auth Banner */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          {currentUser ? (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px]">
                  {currentUser.photoURL ? (
                    <img src={currentUser.photoURL} alt="User" className="w-7 h-7 rounded-full" />
                  ) : (
                    currentUser.email?.[0].toUpperCase() || "U"
                  )}
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-[11px] block leading-tight">
                    {currentUser.displayName || currentUser.email}
                  </span>
                  <span className="text-[9px] text-emerald-700 font-semibold flex items-center gap-0.5">
                    <CheckCircle2 className="w-2.5 h-2.5" /> Authenticated with Firebase
                  </span>
                </div>
              </div>

              <button
                onClick={logout}
                className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
              >
                <LogOut className="w-3 h-3" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-2">
              <div>
                <span className="font-bold text-slate-800 text-[11px] block">
                  Sign in to Sync Firestore Trips
                </span>
                <span className="text-[10px] text-slate-500">
                  Save itineraries across devices safely
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={signInWithGoogle}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold cursor-pointer shadow-2xs"
                >
                  <LogIn className="w-3 h-3" />
                  <span>Google Sign-In</span>
                </button>
                <button
                  onClick={() => signInWithDemoUser()}
                  className="px-2 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  Demo User
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Trips List */}
        <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50">
          {!currentUser ? (
            <div className="p-8 text-center text-slate-500 space-y-2">
              <FolderHeart className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-bold text-xs text-slate-700">Please sign in to view your Firestore database records</p>
              <p className="text-[10px] text-slate-500">
                You can authenticate securely with Google or the configured test account.
              </p>
            </div>
          ) : savedTrips.length === 0 ? (
            <div className="p-8 text-center text-slate-500 space-y-2">
              <Database className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-bold text-xs text-slate-700">No saved itineraries in Firestore yet</p>
              <p className="text-[10px] text-slate-500">
                Generate any itinerary in the planner and tap <strong>"Save to Firestore"</strong> to persist it!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-slate-500 text-[10px] px-1 font-semibold">
                <span>{savedTrips.length} Saved Trip Records in Database</span>
                <span className="font-mono">Collection: /users/{currentUser.uid}/savedTrips</span>
              </div>

              {savedTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="bg-white rounded-xl p-3 border border-slate-200 shadow-xs hover:border-emerald-300 transition-all space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider block">
                        {trip.startingLocation} → {trip.destination}
                      </span>
                      <h4 className="font-bold text-slate-900 text-xs">
                        {trip.destination} ({trip.totalDays} Days)
                      </h4>
                    </div>

                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-bold text-[9px]">
                      Firestore Sync
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                    {trip.summary}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px]">
                    <span className="text-slate-400">
                      Saved: {new Date(trip.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleDelete(trip.id)}
                        disabled={isDeleting === trip.id}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer transition-colors"
                        title="Delete from Firestore"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          onLoadItinerary(trip.itinerary);
                          onClose();
                        }}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer text-[10px]"
                      >
                        Load to Emulator
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
