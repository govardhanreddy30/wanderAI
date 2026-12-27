import React, { useState } from 'react';
import { BookmarkCheck, Plus, Trash2, X, AlertTriangle, ShieldCheck, Clock, MapPin } from 'lucide-react';
import { FixedBooking } from '../types/trip';

interface FixedBookingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookings: FixedBooking[];
  onUpdateBookings: (bookings: FixedBooking[]) => void;
}

export const FixedBookingsModal: React.FC<FixedBookingsModalProps> = ({
  isOpen,
  onClose,
  bookings,
  onUpdateBookings,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<FixedBooking["type"]>("hotel");
  const [newDate, setNewDate] = useState("2026-08-20");
  const [newStartTime, setNewStartTime] = useState("13:00");
  const [newEndTime, setNewEndTime] = useState("14:00");
  const [newLocation, setNewLocation] = useState("");
  const [newDetails, setNewDetails] = useState("");

  if (!isOpen) return null;

  const handleDelete = (id: string) => {
    onUpdateBookings(bookings.filter(b => b.id !== id));
  };

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    const newBooking: FixedBooking = {
      id: "fb-" + Date.now(),
      type: newType,
      title: newTitle,
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      location: newLocation || "City Center",
      details: newDetails || "Confirmed booking reservation"
    };
    onUpdateBookings([...bookings, newBooking]);
    setNewTitle("");
    setNewLocation("");
    setNewDetails("");
    setShowAddForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-xs">
        {/* Header */}
        <div className="p-4 bg-amber-500 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-sm">Fixed Bookings & Hard Constraints</h2>
              <p className="text-[10px] text-amber-100">Transport arrivals/departures & Hotel check-ins</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex-1 overflow-y-auto space-y-3">
          {/* Rules Banner */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-900 leading-relaxed">
              <strong>Collision Prevention Guarantee:</strong> Gemini will strictly respect these timestamps and never schedule activities before your arrival (e.g. before 11:30 AM) or conflict with your hotel check-in.
            </p>
          </div>

          {/* List of Bookings */}
          <div className="space-y-2">
            {bookings.length === 0 ? (
              <div className="text-center py-6 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No fixed bookings added yet.
              </div>
            ) : (
              bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex items-start justify-between gap-2"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px] uppercase">
                        {booking.type}
                      </span>
                      <span className="font-bold text-slate-800 text-[11px]">{booking.title}</span>
                    </div>

                    <div className="flex items-center gap-3 text-[10px] text-slate-500 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {booking.date} • {booking.startTime} - {booking.endTime}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-[10px] text-slate-600">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{booking.location}</span>
                    </div>

                    {booking.details && (
                      <p className="text-[10px] text-slate-500 italic bg-slate-50 p-1.5 rounded-md">
                        "{booking.details}"
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => handleDelete(booking.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Remove Booking"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add Booking Section */}
          {showAddForm ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 mt-2">
              <h3 className="font-bold text-slate-800 text-[11px]">Add Confirmed Booking</h3>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 font-medium">Type</label>
                  <select
                    value={newType}
                    onChange={(e: any) => setNewType(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="train">Train</option>
                    <option value="flight">Flight</option>
                    <option value="bus">Bus</option>
                    <option value="hotel">Hotel Check-in</option>
                    <option value="activity">Fixed Event</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-medium">Date</label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-medium">Booking Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Express Train MAS to SBC"
                  className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 font-medium">Start Time</label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-medium">End / Arrival Time</label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-medium">Location</label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="e.g. Bangalore City Railway Station"
                  className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={handleAdd}
                  className="flex-1 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Booking
                </button>
                <button
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full py-2 border-2 border-dashed border-amber-300 hover:border-amber-400 bg-amber-50/50 hover:bg-amber-50 text-amber-800 font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Fixed Transport or Hotel Booking</span>
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
