export interface ActivityItem {
  time: string;
  place: string;
  duration: number;
  type: 'attraction' | 'dining' | 'transit' | 'hotel' | 'sightseeing' | 'culture' | 'nature' | 'shopping' | 'relaxation';
  estimatedCost: number;
  reason: string;
  location?: string;
  category?: string;
  costNote?: string;
  openingHours?: string;
  insiderTip?: string;
  whatToBring?: string[];
  travelFromPrevious?: string;
}

export interface DayPlan {
  day: number;
  date?: string;
  theme?: string;
  activities: ActivityItem[];
  neighborhood?: string;
  dayWeather?: string;
  proTips?: string[];
  clothingAdvice?: string;
  transitSummary?: string;
  dailyBudgetEstimate?: string;
}

export interface TripItinerary {
  id?: string;
  destination: string;
  startingLocation: string;
  startDate?: string;
  endDate?: string;
  totalDays: number;
  summary: string;
  days: DayPlan[];
  estimatedBudget: {
    transport: number;
    hotel: number;
    food: number;
    activities: number;
    localTransport: number;
    total: number;
  };
  fixedBookingsIncorporated?: number;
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
  travelStyle?: string;
  accommodationPreference?: string;
  transportationPreference?: string;
}
