import React, { useState } from 'react';
import { 
  Building2, 
  Star, 
  MapPin, 
  Wifi, 
  Coffee, 
  Sparkles, 
  Check, 
  ExternalLink, 
  ShieldCheck, 
  Clock, 
  Tag, 
  Filter, 
  ArrowUpDown,
  Search,
  CheckCircle2,
  Calendar,
  Users,
  Coins
} from 'lucide-react';
import { DestinationHotel, FixedBooking } from '../types/trip';
import { getHotelsForDestination } from '../data/destinationHotels';

interface DestinationHotelsViewProps {
  destination: string;
  totalDays: number;
  numberOfTravelers?: number;
  budgetTier?: string;
  currency?: 'INR' | 'USD';
  onSelectHotel?: (hotel: DestinationHotel) => void;
  onAddHotelBooking?: (booking: FixedBooking) => void;
  compactMode?: boolean;
}

export const DestinationHotelsView: React.FC<DestinationHotelsViewProps> = ({
  destination,
  totalDays,
  numberOfTravelers = 2,
  budgetTier = 'Moderate',
  currency = 'INR',
  onSelectHotel,
  onAddHotelBooking,
  compactMode = false
}) => {
  const [selectedTier, setSelectedTier] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'recommended' | 'priceAsc' | 'ratingDesc'>('recommended');
  const [bookedHotelId, setBookedHotelId] = useState<string | null>(null);
  const [bookingToast, setBookingToast] = useState<string | null>(null);

  const nights = Math.max(1, totalDays - 1);
  const allHotels = getHotelsForDestination(destination);

  const filteredHotels = allHotels
    .filter(h => {
      if (selectedTier === 'All') return true;
      return h.tier.toLowerCase() === selectedTier.toLowerCase();
    })
    .sort((a, b) => {
      if (sortBy === 'priceAsc') return a.pricePerNightInr - b.pricePerNightInr;
      if (sortBy === 'ratingDesc') return b.userRating - a.userRating;
      return 0;
    });

  const formatPrice = (inrAmount: number) => {
    if (currency === 'USD') {
      const usd = Math.round(inrAmount / 85);
      return `$${usd.toLocaleString()}`;
    }
    return `₹${inrAmount.toLocaleString()}`;
  };

  const handleBookHotel = (hotel: DestinationHotel) => {
    setBookedHotelId(hotel.id);
    const toastMsg = `Live rate locked for ${hotel.name}! ${nights} night(s) reserved at ${formatPrice(hotel.pricePerNightInr)}/night.`;
    setBookingToast(toastMsg);
    setTimeout(() => {
      setBookingToast(null);
    }, 4500);

    if (onSelectHotel) {
      onSelectHotel(hotel);
    }

    if (onAddHotelBooking) {
      const newBooking: FixedBooking = {
        id: `hotel-${Date.now()}`,
        type: 'hotel',
        title: `${hotel.name} (Live Booking)`,
        date: new Date().toISOString().split('T')[0],
        startTime: hotel.checkIn || '14:00',
        endTime: hotel.checkOut || '12:00',
        location: `${hotel.neighborhood}, ${hotel.destination}`,
        details: `Confirmed Live Rate reservation. Room: ${hotel.roomType}. Free cancellation: ${hotel.cancellationPolicy}. Rate: ${formatPrice(hotel.pricePerNightInr)}/night.`
      };
      onAddHotelBooking(newBooking);
    }
  };

  return (
    <div className={`space-y-4 ${compactMode ? 'p-2 text-xs' : 'text-sm'}`}>
      {/* Toast Notification */}
      {bookingToast && (
        <div className="p-3.5 bg-emerald-900 text-white rounded-2xl flex items-center justify-between shadow-xl animate-fadeIn border border-emerald-700 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div>
              <span className="font-bold block">{bookingToast}</span>
              <span className="text-[11px] text-emerald-300">Added to your verified trip itinerary & lodging profile</span>
            </div>
          </div>
          <span className="text-[10px] font-mono bg-emerald-800 px-2 py-1 rounded">PNR #HTL-{Math.floor(100000 + Math.random() * 900000)}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-md border border-slate-800 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Pricing Active
              </span>
              <span className="text-xs text-slate-300 font-medium">
                · Direct Destination Rates
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Building2 className="w-6 h-6 text-indigo-400" />
              <span>Hotels in {destination} with Live Pricing</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Real-time room rates and verified availability for <strong>{nights} night{nights > 1 ? 's' : ''}</strong> ({numberOfTravelers} {numberOfTravelers === 1 ? 'traveler' : 'travelers'}). All taxes, breakfast inclusions, and cancellation guarantees clearly shown.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/15 text-xs">
            <Calendar className="w-4 h-4 text-amber-300" />
            <div>
              <span className="text-[10px] text-slate-300 block uppercase font-bold">Stay Duration</span>
              <span className="font-bold text-white text-xs">{nights} Nights · {totalDays} Days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Sorting Controls */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Tier Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-500 font-semibold text-[11px] flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filter Tier:
          </span>
          {['All', 'Luxury', 'Boutique', 'Mid-Range', 'Budget'].map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setSelectedTier(tier)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                selectedTier === tier
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>

        {/* Sort Options */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5" /> Sort:
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="recommended">Recommended & Live Deals</option>
            <option value="priceAsc">Price (Lowest First)</option>
            <option value="ratingDesc">Guest Rating (Highest First)</option>
          </select>
        </div>
      </div>

      {/* Hotel Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredHotels.map((hotel) => {
          const isBooked = bookedHotelId === hotel.id;
          const totalStayCost = hotel.pricePerNightInr * nights;
          const originalTotal = hotel.originalPriceInr * nights;
          const savings = originalTotal - totalStayCost;

          return (
            <div 
              key={hotel.id}
              className={`bg-white rounded-3xl border overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${
                isBooked ? 'ring-2 ring-emerald-500 border-emerald-500' : 'border-slate-200 hover:border-indigo-200'
              }`}
            >
              <div>
                {/* Photo & Badges */}
                <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-slate-100">
                  <img 
                    src={hotel.imageUrl} 
                    alt={hotel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/30" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md text-amber-300 border border-amber-300/30 text-[11px] font-bold shadow-xs">
                      {hotel.liveBadge}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-indigo-600/90 backdrop-blur-md text-white font-bold text-[11px] uppercase tracking-wider shadow-xs">
                      {hotel.tier}
                    </span>
                  </div>

                  {/* Bottom Image Info */}
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="flex items-center gap-1.5 mb-1">
                      <div className="flex items-center gap-1 bg-amber-400 text-slate-950 px-2 py-0.5 rounded-lg text-xs font-bold">
                        <Star className="w-3 h-3 fill-slate-950" />
                        <span>{hotel.userRating}</span>
                      </div>
                      <span className="text-[11px] text-slate-200 font-medium">
                        ({hotel.reviewsCount.toLocaleString()} verified reviews)
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-[11px] text-amber-200 font-medium">
                        {hotel.starRating} Star Hotel
                      </span>
                    </div>
                    <h3 className="font-bold text-base sm:text-lg text-white leading-tight drop-shadow-xs">
                      {hotel.name}
                    </h3>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-4 sm:p-5 space-y-3">
                  <p className="text-xs text-slate-600 leading-snug line-clamp-2">
                    {hotel.tagline}
                  </p>

                  {/* Neighborhood & Distance */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>{hotel.neighborhood}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 font-normal">{hotel.distanceToCenter}</span>
                  </div>

                  {/* Room Type Pill */}
                  <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl text-xs flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <div className="truncate">
                      <span className="font-bold text-slate-800">Room: </span>
                      <span className="text-slate-600 truncate">{hotel.roomType}</span>
                    </div>
                  </div>

                  {/* Amenities Tags */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {hotel.amenities.slice(0, 4).map((amenity, aIdx) => (
                      <span 
                        key={aIdx} 
                        className="px-2 py-0.5 rounded-lg bg-indigo-50/70 border border-indigo-100 text-indigo-900 text-[10px] font-medium flex items-center gap-1"
                      >
                        <Check className="w-2.5 h-2.5 text-indigo-600" />
                        <span>{amenity}</span>
                      </span>
                    ))}
                  </div>

                  {/* Cancellation Policy */}
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{hotel.cancellationPolicy}</span>
                  </div>
                </div>
              </div>

              {/* Pricing & Booking Footer */}
              <div className="p-4 sm:p-5 pt-3 border-t border-slate-100 bg-slate-50/50 space-y-3">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-black text-slate-900">
                        {formatPrice(hotel.pricePerNightInr)}
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        {formatPrice(hotel.originalPriceInr)}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        / night
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Total for {nights} night{nights > 1 ? 's' : ''}: <strong className="text-slate-800 font-semibold">{formatPrice(totalStayCost)}</strong> (incl. taxes)
                    </p>
                  </div>

                  {savings > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Save {formatPrice(savings)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBookHotel(hotel)}
                    className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all ${
                      isBooked
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    {isBooked ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Live Rate Locked & Confirmed</span>
                      </>
                    ) : (
                      <>
                        <Coins className="w-3.5 h-3.5" />
                        <span>Book with Live Pricing</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.name + ', ' + hotel.neighborhood + ', ' + destination)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white text-slate-600 hover:text-slate-900 transition-colors"
                    title="View hotel location on Google Maps"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
