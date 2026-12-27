export interface FixedBooking {
  id: string;
  type: 'flight' | 'train' | 'bus' | 'hotel' | 'activity';
  title: string;
  date: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  location: string;
  details: string;
}

export interface RealPlace {
  id: string;
  name: string;
  category: string;
  rating: number;
  address: string;
  openingHours: string;
  durationMinutes: number;
}

export interface RealWeather {
  date: string;
  condition: string;
  temperature: string;
  advice: string;
}

export interface RealTravelTime {
  from: string;
  to: string;
  durationMinutes: number;
  mode: string;
}

export interface TripPlanRequest {
  startingLocation: string;
  destination: string;
  startDate: string;
  endDate: string;
  numberOfDays: number;
  numberOfTravelers: number;
  budget: string;
  interests: string[];
  preferredTransport: string;
  fixedBookings: FixedBooking[];
  realPlaces: RealPlace[];
  realWeather: RealWeather[];
  realTravelTimes: RealTravelTime[];
  engine?: 'ollama' | 'gemini' | 'auto';
  ollamaModel?: string;
  ollamaHost?: string;
  testFailureMode?: 'none' | 'empty_response' | 'invalid_json' | 'api_error' | 'timeout' | 'network_loss';
}

export interface ActivityItem {
  time: string;
  title: string;
  description: string;
  location: string;
  durationMinutes: number;
  category?: string;
  isFixedBooking?: boolean;
  travelFromPrevious?: string;
  transitMode?: 'metro' | 'walk' | 'cab' | 'auto' | 'bus' | 'train' | 'ferry' | 'flight' | string;
  transitDurationMinutes?: number;
  transitDistanceKm?: string;
  estimatedCost?: number;
  costNote?: string;
  openingHours?: string;
  bestTimeToVisit?: string;
  insiderTip?: string;
  whatToBring?: string[];
  rating?: number;
  contactPhone?: string;
}

export interface DayPlan {
  day: number;
  date: string;
  theme?: string;
  dayWeather?: string;
  dailyBudgetEstimate?: string;
  transitSummary?: string;
  proTips?: string[];
  clothingAdvice?: string;
  neighborhood?: string;
  activities: ActivityItem[];
}

export interface CostCategoryItem {
  name: string;
  categoryKey: 'activities' | 'transport' | 'lodging' | 'dining' | 'misc';
  value: number;
  percentage: number;
  color: string;
  itemCount: number;
  description: string;
}

export interface ItineraryCostBreakdown {
  currency: string;
  totalCost: number;
  perTravelerCost: number;
  budgetTier: string;
  categories: CostCategoryItem[];
}

export interface TripItinerary {
  destination: string;
  startingLocation: string;
  totalDays: number;
  summary: string;
  fixedBookingsIncorporated: number;
  weatherNotes?: string;
  budgetEstimate?: string;
  costBreakdown?: ItineraryCostBreakdown;
  days: DayPlan[];
}

export interface GenerateItineraryResponse {
  success: boolean;
  itinerary?: TripItinerary;
  error?: string;
  errorCode?: string;
  modelUsed?: string;
  executionTimeMs?: number;
  rawResponse?: string;
}

export type TicketType = 'flight' | 'bus' | 'ship' | 'cab' | 'attraction';

export interface TicketOffer {
  id: string;
  type: TicketType;
  operator: string;
  operatorLogo?: string;
  title: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  vehicleOrCode: string; // e.g. "6E 2134", "KSRTC Airavat Multi-Axle", "Mandovi Royal Ferry"
  priceInr: number;
  currency: string;
  seatsAvailable: number;
  rating: number;
  reviewsCount: number;
  badge?: 'Fastest' | 'Cheapest' | 'Popular' | 'Eco-Friendly' | 'Luxury' | 'Instant Confirm';
  amenities: string[];
  cancellationPolicy: string;
  category?: string;
}

export interface BookingPassenger {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  idType: 'aadhaar' | 'passport' | 'driving_license' | 'voter_id';
  idNumber: string;
  seatPreference?: string;
}

export interface ConfirmedBookingRecord {
  id: string;
  pnr: string;
  ticketOffer: TicketOffer;
  travelers: BookingPassenger[];
  travelDate: string;
  contactEmail: string;
  contactPhone: string;
  totalAmount: number;
  currency: string;
  paymentMethod: 'card' | 'upi' | 'netbanking' | 'gpay';
  paymentDetailsSummary: string;
  transactionId: string;
  bookingStatus: 'CONFIRMED' | 'PENDING' | 'CANCELLED';
  qrCodeData: string;
  bookedAt: string;
  addedToItinerary?: boolean;
}

export interface DestinationHotel {
  id: string;
  destination: string;
  name: string;
  tagline: string;
  starRating: number;
  userRating: number;
  reviewsCount: number;
  tier: 'Luxury' | 'Boutique' | 'Mid-Range' | 'Budget';
  pricePerNightInr: number;
  originalPriceInr: number;
  currency: string;
  liveBadge: string;
  imageUrl: string;
  amenities: string[];
  neighborhood: string;
  distanceToCenter: string;
  checkIn: string;
  checkOut: string;
  roomType: string;
  cancellationPolicy: string;
  verifiedLive: boolean;
  lastUpdated: string;
  highlights: string[];
}

