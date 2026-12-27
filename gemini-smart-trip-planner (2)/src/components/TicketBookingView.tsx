import React, { useState, useEffect } from 'react';
import { 
  Plane, 
  Bus, 
  Ship, 
  Car, 
  Ticket, 
  Search, 
  SlidersHorizontal, 
  CheckCircle2, 
  ShieldCheck, 
  Clock, 
  MapPin, 
  Sparkles, 
  QrCode, 
  ArrowRight, 
  ArrowLeftRight, 
  Star, 
  BookmarkCheck,
  RefreshCw,
  Info,
  Calendar,
  Users,
  ChevronRight,
  ExternalLink,
  X,
  RotateCw,
  AlertCircle
} from 'lucide-react';
import { TicketOffer, TicketType, ConfirmedBookingRecord, FixedBooking } from '../types/trip';
import { SecurePaymentModal } from './SecurePaymentModal';
import { PaymentProcessingLottieAnimation } from './PaymentProcessingLottieAnimation';
import { bookingService } from '../lib/db';
import { useAuth } from '../context/AuthContext';

interface TicketBookingViewProps {
  currentOrigin?: string;
  currentDestination?: string;
  currentDate?: string;
  numberOfTravelers?: number;
  currentUserEmail?: string;
  onAddFixedBooking?: (booking: FixedBooking) => void;
  onBackToPlanner?: () => void;
}

export const TicketBookingView: React.FC<TicketBookingViewProps> = ({
  currentOrigin = "Chennai",
  currentDestination = "Bangalore",
  currentDate = "2026-08-20",
  numberOfTravelers = 2,
  currentUserEmail = "govardhanreddy242@gmail.com",
  onAddFixedBooking,
  onBackToPlanner
}) => {
  // Search parameters
  const [origin, setOrigin] = useState(currentOrigin);
  const [destination, setDestination] = useState(currentDestination);
  const [travelDate, setTravelDate] = useState(currentDate);
  const [travelerCount, setTravelerCount] = useState(numberOfTravelers);
  const [selectedType, setSelectedType] = useState<TicketType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'price' | 'duration' | 'rating'>('price');
  
  // Data state
  const [tickets, setTickets] = useState<TicketOffer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<{message: string, isProviderError: boolean} | null>(null);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [viewTab, setViewTab] = useState<'search' | 'my_bookings'>('search');

  // Animation Demo Preview State
  const [showAnimationPreview, setShowAnimationPreview] = useState(false);
  const [previewMethod, setPreviewMethod] = useState<'card' | 'upi' | 'netbanking' | 'gpay'>('upi');
  const [previewKey, setPreviewKey] = useState(0);

  // Confirmed bookings list
  const [myBookings, setMyBookings] = useState<ConfirmedBookingRecord[]>([]);

  // Checkout Modal State
  const [selectedTicketForBooking, setSelectedTicketForBooking] = useState<TicketOffer | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const inrToUsd = 0.0118; // approx 1 USD = ~85 INR

  // Fetch available tickets from server
  const fetchTickets = async () => {
    setIsLoading(true);
    setApiError(null);
    setTickets([]);
    try {
      const queryType = selectedType === 'all' ? '' : selectedType;
      const res = await fetch(`/api/tickets/search?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&type=${queryType}&date=${travelDate}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.tickets)) {
        setTickets(data.tickets);
      } else {
        // Backend sent a provider unavailability error
        setApiError({
          message: data.message || data.error || "Live availability currently unavailable.",
          isProviderError: data.errorCode === "PROVIDER_UNAVAILABLE"
        });
      }
    } catch (e: any) {
      console.error("Failed to load live tickets:", e);
      setApiError({
        message: "Failed to connect to the live booking service.",
        isProviderError: false
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch user bookings from Firestore
  const { currentUser } = useAuth();
  
  const fetchMyBookings = async () => {
    if (!currentUser) return;
    try {
      // For now, getting all bookings for the user. db.ts needs a getUserBookings or we filter manually.
      // We'll update this to fetch user bookings
      const bookingsRef = await bookingService.getTripBookings(currentUser.uid); 
      // Note: we can map the firestore booking to ConfirmedBookingRecord
      if (Array.isArray(bookingsRef)) {
        setMyBookings(bookingsRef as any);
      }
    } catch (e) {
      console.error("Failed to fetch confirmed bookings from Firestore:", e);
    }
  };

  useEffect(() => {
    fetchTickets();
    fetchMyBookings();
  }, [origin, destination, selectedType, travelDate]);

  const handleSwapLocations = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
  };

  const handleOpenBookingModal = (ticket: TicketOffer) => {
    setSelectedTicketForBooking(ticket);
    setIsModalOpen(true);
  };

  const handleBookingCompleted = async (booking: ConfirmedBookingRecord, fixedBooking: FixedBooking) => {
    if (currentUser) {
      try {
        await bookingService.saveBooking({
          tripId: currentUser.uid, // Grouping by user ID for this view
          userId: currentUser.uid,
          type: booking.type as any,
          providerId: booking.pnr,
          status: 'confirmed',
          details: booking,
          price: booking.pricePaid
        });
      } catch (err) {
        console.error("Failed to save booking to Firestore", err);
      }
    }
    setMyBookings(prev => [booking, ...prev]);
    if (onAddFixedBooking) {
      onAddFixedBooking(fixedBooking);
    }
    setNotification(`Ticket confirmed! PNR ${booking.pnr} locked into your trip itinerary & saved to Database.`);
    setTimeout(() => setNotification(null), 5000);
  };

  const formatPrice = (inr: number) => {
    if (currency === 'USD') {
      return `$${Math.round(inr * inrToUsd).toLocaleString()}`;
    }
    return `₹${inr.toLocaleString()}`;
  };

  // Sort tickets
  const sortedTickets = [...tickets].sort((a, b) => {
    if (sortBy === 'price') return a.priceInr - b.priceInr;
    if (sortBy === 'rating') return b.rating - a.rating;
    return a.duration.localeCompare(b.duration);
  });

  const getModeIcon = (type: TicketType) => {
    switch (type) {
      case 'flight': return Plane;
      case 'bus': return Bus;
      case 'ship': return Ship;
      case 'cab': return Car;
      default: return Ticket;
    }
  };

  return (
    <div className="p-3.5 space-y-3.5 text-slate-800 text-xs">
      
      {/* Top Banner & Quick Controls */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white p-3.5 rounded-2xl shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center text-amber-300">
              <Ticket className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white flex items-center gap-1.5">
                <span>Real-Time Ticket Booking</span>
                <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-[9px] font-mono">
                  Live Prices
                </span>
              </h2>
              <p className="text-[10px] text-slate-300">
                Flights, Buses, Ships, Cabs & Destination Itinerary Passes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                setPreviewKey(k => k + 1);
                setShowAnimationPreview(true);
              }}
              className="px-2 py-1 bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-300/40 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
              title="Preview 'Processing Payment' Lottie-style vector animation"
            >
              <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" />
              <span>Animation Demo</span>
            </button>

            <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg border border-white/10 text-[10px]">
              <button
                onClick={() => setCurrency('INR')}
                className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                  currency === 'INR' ? 'bg-amber-400 text-slate-900 shadow-2xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                ₹ INR
              </button>
              <button
                onClick={() => setCurrency('USD')}
                className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                  currency === 'USD' ? 'bg-amber-400 text-slate-900 shadow-2xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                $ USD
              </button>
            </div>
          </div>
        </div>

        {/* View Switcher: Live Search vs My Bookings */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setViewTab('search')}
            className={`py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              viewTab === 'search'
                ? 'bg-white text-indigo-900 shadow-xs'
                : 'bg-white/10 hover:bg-white/15 text-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search Tickets ({tickets.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewTab('my_bookings')}
            className={`py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              viewTab === 'my_bookings'
                ? 'bg-amber-400 text-slate-900 shadow-xs'
                : 'bg-white/10 hover:bg-white/15 text-slate-200'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>My Bookings ({myBookings.length})</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-[11px] font-semibold flex items-center gap-2 animate-fadeIn shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* VIEW: SEARCH & TICKETS CATALOG */}
      {viewTab === 'search' && (
        <div className="space-y-3">
          {/* Origin & Destination Interactive Search Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 relative">
              <div>
                <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Origin City</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-indigo-500"
                    placeholder="Origin"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Destination City</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-indigo-500"
                    placeholder="Destination"
                  />
                </div>
              </div>

              {/* Swap Button */}
              <button
                type="button"
                onClick={handleSwapLocations}
                className="hidden sm:flex absolute left-1/2 top-6 -translate-x-1/2 w-6 h-6 bg-white border border-slate-300 rounded-full items-center justify-center text-slate-600 hover:text-indigo-600 hover:border-indigo-400 shadow-2xs cursor-pointer"
                title="Swap Origin and Destination"
              >
                <ArrowLeftRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
              <div>
                <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Travel Date</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="w-full pl-8 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Travelers</label>
                <div className="relative">
                  <Users className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <select
                    value={travelerCount}
                    onChange={(e) => setTravelerCount(parseInt(e.target.value) || 1)}
                    className="w-full pl-8 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-indigo-500"
                  >
                    {[1, 2, 3, 4, 5, 6].map(num => (
                      <option key={num} value={num}>{num} Traveler{num > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Mode Categories Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
            {[
              { id: 'all', label: 'All Modes', icon: Sparkles },
              { id: 'flight', label: 'Flights', icon: Plane },
              { id: 'bus', label: 'Buses', icon: Bus },
              { id: 'ship', label: 'Ships & Ferries', icon: Ship },
              { id: 'cab', label: 'Cabs & Transit', icon: Car },
              { id: 'attraction', label: 'Local Passes', icon: Ticket }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = selectedType === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedType(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sort & Result Stats Row */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
            <span>Showing {sortedTickets.length} available real-life tickets</span>
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3 h-3 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white border border-slate-200 rounded-lg px-2 py-0.5 font-semibold text-slate-700 focus:outline-none"
              >
                <option value="price">Cheapest First</option>
                <option value="rating">Top Rated</option>
                <option value="duration">Fastest Duration</option>
              </select>
            </div>
          </div>

          {/* Ticket Offers Cards List */}
          {isLoading ? (
            <div className="py-12 text-center space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
              <p className="text-slate-500 text-xs">Querying live fares and transport matrix...</p>
            </div>
          ) : apiError ? (
            <div className="py-10 text-center space-y-3 bg-red-50 border border-red-100 rounded-2xl px-4 mt-4">
              <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
              <div>
                <p className="text-red-700 font-bold text-sm mb-1">Live availability currently unavailable</p>
                <p className="text-red-600/80 text-xs">{apiError.message}</p>
                {apiError.isProviderError && (
                  <p className="text-[10px] text-red-500/70 mt-2">
                    Please configure valid provider API keys in your .env file to enable real bookings.
                  </p>
                )}
              </div>
            </div>
          ) : sortedTickets.length === 0 ? (
            <div className="py-12 text-center text-slate-500 mt-4 bg-slate-50 rounded-2xl">
              No tickets found for this route and date.
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedTickets.map((ticket) => {
                const TypeIcon = getModeIcon(ticket.type);

                return (
                  <div
                    key={ticket.id}
                    className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-all space-y-2.5"
                  >
                    {/* Carrier & Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-base shrink-0">
                          {ticket.operatorLogo || <TypeIcon className="w-4 h-4 text-indigo-600" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-slate-900 text-xs">{ticket.operator}</h4>
                            {ticket.badge && (
                              <span className="px-1.5 py-0.2 bg-amber-50 text-amber-800 border border-amber-200 rounded font-bold text-[9px]">
                                {ticket.badge}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            {ticket.vehicleOrCode}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-black text-slate-900 font-mono">
                          {formatPrice(ticket.priceInr)}
                        </span>
                        <span className="text-[9px] text-slate-400 block">per traveler</span>
                      </div>
                    </div>

                    {/* Route Schedule & Duration */}
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-center justify-between text-[11px]">
                      <div>
                        <span className="font-mono font-bold text-indigo-700 text-xs block">
                          {ticket.departureTime}
                        </span>
                        <span className="text-slate-500 text-[10px] truncate max-w-[110px] block">
                          {ticket.origin}
                        </span>
                      </div>

                      <div className="text-center px-1">
                        <span className="text-[10px] font-semibold text-slate-500">{ticket.duration}</span>
                        <div className="w-14 h-0.5 bg-indigo-200 my-0.5 relative mx-auto">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 absolute -top-0.5 right-0" />
                        </div>
                        <span className="text-[8px] text-emerald-600 font-bold">Non-Stop</span>
                      </div>

                      <div className="text-right">
                        <span className="font-mono font-bold text-indigo-700 text-xs block">
                          {ticket.arrivalTime}
                        </span>
                        <span className="text-slate-500 text-[10px] truncate max-w-[110px] block">
                          {ticket.destination}
                        </span>
                      </div>
                    </div>

                    {/* Amenities & Rating */}
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500 pt-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="flex items-center gap-0.5 font-bold text-slate-700">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          <span>{ticket.rating}</span>
                          <span className="text-slate-400 font-normal">({ticket.reviewsCount})</span>
                        </span>

                        {ticket.amenities.slice(0, 2).map((amenity, i) => (
                          <span key={i} className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 font-medium text-[9px]">
                            {amenity}
                          </span>
                        ))}
                      </div>

                      <span className="text-emerald-700 font-medium text-[10px]">
                        {ticket.seatsAvailable} seats available
                      </span>
                    </div>

                    {/* Action Bar: Cancellation info & Book Button */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[9px] text-slate-400 truncate max-w-[160px]">
                        {ticket.cancellationPolicy}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleOpenBookingModal(ticket)}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Book & Pay</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW: MY CONFIRMED BOOKINGS */}
      {viewTab === 'my_bookings' && (
        <div className="space-y-3 animate-fadeIn">
          {myBookings.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
                <Ticket className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-800 text-xs">No Confirmed Bookings Yet</h4>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Search available flights, buses, cruises, cabs or local destination passes and book with our secure checkout.
              </p>
              <button
                type="button"
                onClick={() => setViewTab('search')}
                className="mt-2 px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
              >
                Explore Live Tickets
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{myBookings.length} Confirmed PNR(s) Active</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> All Locked into Itinerary
                </span>
              </div>

              {myBookings.map((b) => (
                <div
                  key={b.id}
                  className="bg-white border-2 border-indigo-100 rounded-2xl shadow-xs overflow-hidden text-xs"
                >
                  <div className="bg-indigo-600 text-white p-3 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] font-mono text-indigo-200 block uppercase">PNR Number</span>
                      <span className="font-mono font-black text-sm text-amber-300">{b.pnr}</span>
                    </div>

                    <div className="text-right">
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-200 px-2 py-0.5 rounded-full font-bold uppercase border border-emerald-400/30">
                        {b.bookingStatus}
                      </span>
                      <span className="text-[9px] text-indigo-200 block mt-0.5">Date: {b.travelDate}</span>
                    </div>
                  </div>

                  <div className="p-3 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">{b.ticketOffer.title}</h4>
                        <p className="text-[10px] text-slate-500">{b.ticketOffer.operator} • {b.ticketOffer.vehicleOrCode}</p>
                      </div>
                      <div className="text-right font-mono">
                        <span className="font-black text-slate-900 text-xs">₹{b.totalAmount.toLocaleString()}</span>
                        <span className="text-[9px] text-slate-400 block">{b.travelers.length} traveler(s)</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 flex items-center justify-between text-[10px]">
                      <div>
                        <span className="text-slate-400 block text-[8px]">Departure</span>
                        <span className="font-bold text-slate-800">{b.ticketOffer.departureTime}</span>
                      </div>
                      <div className="text-center font-semibold text-indigo-600">
                        {b.ticketOffer.duration}
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block text-[8px]">Arrival</span>
                        <span className="font-bold text-slate-800">{b.ticketOffer.arrivalTime}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <QrCode className="w-4 h-4 text-slate-700" />
                        <span>Pass: {b.travelers[0]?.name}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTicketForBooking(b.ticketOffer);
                          setIsModalOpen(true);
                        }}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-[10px] cursor-pointer"
                      >
                        View Full E-Ticket
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Checkout Payment Modal */}
      <SecurePaymentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        ticketOffer={selectedTicketForBooking}
        travelDate={travelDate}
        defaultTravelerCount={travelerCount}
        currentUserEmail={currentUserEmail}
        onBookingSuccess={handleBookingCompleted}
      />

      {/* Interactive 'Processing Payment' Lottie-Style Animation Preview Modal */}
      {showAnimationPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/65 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden flex flex-col text-slate-800 text-xs">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 animate-spin [animation-duration:12s]" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-white">Payment Processing Animation</h4>
                  <p className="text-[10px] text-slate-300">Vector Lottie-Style Real-Time Feedback</p>
                </div>
              </div>

              <button
                onClick={() => setShowAnimationPreview(false)}
                className="p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Payment Method Switcher Controls */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-600">Simulate Method:</span>
              <div className="flex items-center gap-1">
                {(['upi', 'card', 'gpay', 'netbanking'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setPreviewMethod(m);
                      setPreviewKey(k => k + 1);
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase cursor-pointer transition-all ${
                      previewMethod === m
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Animation Canvas */}
            <div className="p-4 bg-white flex items-center justify-center">
              <PaymentProcessingLottieAnimation
                key={previewKey}
                amount={4250}
                paymentMethod={previewMethod}
                operatorName="Air India Express"
                vehicleOrCode="IX-812"
                travelerCount={2}
              />
            </div>

            {/* Modal Footer Controls */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={() => setPreviewKey(k => k + 1)}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCw className="w-3 h-3" />
                <span>Replay Animation</span>
              </button>

              <button
                onClick={() => setShowAnimationPreview(false)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer shadow-2xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
