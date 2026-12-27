import { FixedBooking, RealPlace, RealWeather, RealTravelTime } from '../types/trip';

export interface DestinationPreset {
  destination: string;
  country: string;
  startingLocation: string;
  defaultDays: number;
  imageUrl: string;
  tagline: string;
  fixedBookings: FixedBooking[];
  realPlaces: RealPlace[];
  realWeather: RealWeather[];
  realTravelTimes: RealTravelTime[];
}

export const DESTINATION_PRESETS: Record<string, DestinationPreset> = {
  "Bangalore": {
    destination: "Bangalore",
    country: "India",
    startingLocation: "Chennai",
    defaultDays: 3,
    imageUrl: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=900&auto=format&fit=crop&q=80",
    tagline: "Silicon Valley of India & Serene Garden City",
    fixedBookings: [
      {
        id: "fb-1",
        type: "train",
        title: "Vande Bharat Express (MAS to SBC)",
        date: "2026-08-20",
        startTime: "06:00",
        endTime: "11:30",
        location: "Krantivira Sangolli Rayanna (Bengaluru Station)",
        details: "Confirmed Seat Coach C4-28. Scheduled service at 11:30 AM."
      },
      {
        id: "fb-2",
        type: "hotel",
        title: "The Oberoi Hotel Check-in (Live Rate ₹9,800/nt)",
        date: "2026-08-20",
        startTime: "12:30",
        endTime: "13:30",
        location: "MG Road, Bengaluru",
        details: "Confirmed Luxury 5★ garden-view room. Live pricing verified."
      }
    ],
    realPlaces: [
      {
        id: "p-1",
        name: "Lalbagh Botanical Garden",
        category: "Sightseeing",
        rating: 4.6,
        address: "Mavalli, Bengaluru",
        openingHours: "06:00 - 19:00",
        durationMinutes: 120
      },
      {
        id: "p-2",
        name: "Bangalore Palace",
        category: "Culture",
        rating: 4.4,
        address: "Vasanth Nagar, Bengaluru",
        openingHours: "10:00 - 17:30",
        durationMinutes: 90
      },
      {
        id: "p-3",
        name: "Cubbon Park & State Library",
        category: "Sightseeing",
        rating: 4.7,
        address: "Kasturba Road, Bengaluru",
        openingHours: "06:00 - 18:00",
        durationMinutes: 90
      },
      {
        id: "p-4",
        name: "MTR (Mavalli Tiffin Room)",
        category: "Dining",
        rating: 4.8,
        address: "Lalbagh Fort Road, Bengaluru",
        openingHours: "06:30 - 21:00",
        durationMinutes: 60
      },
      {
        id: "p-5",
        name: "Visvesvaraya Industrial & Technological Museum",
        category: "Sightseeing",
        rating: 4.5,
        address: "Near Cubbon Park, Bengaluru",
        openingHours: "09:30 - 18:00",
        durationMinutes: 120
      }
    ],
    realWeather: [
      {
        date: "2026-08-20",
        condition: "Partly Cloudy",
        temperature: "27°C / 20°C",
        advice: "Pleasant breeze with slight evening drizzle risk. Carry a compact umbrella."
      },
      {
        date: "2026-08-21",
        condition: "Scattered Showers",
        temperature: "25°C / 19°C",
        advice: "Afternoon showers expected. Ideal for museum and palace indoor exploration."
      },
      {
        date: "2026-08-22",
        condition: "Sunny & Mild",
        temperature: "28°C / 21°C",
        advice: "Clear skies. Great for early morning park walks and street food tours."
      }
    ],
    realTravelTimes: [
      {
        from: "SBC Station",
        to: "The Oberoi (MG Road)",
        durationMinutes: 25,
        mode: "Metro Purple Line / Taxi"
      },
      {
        from: "The Oberoi",
        to: "Lalbagh Garden",
        durationMinutes: 20,
        mode: "Auto-Rickshaw"
      },
      {
        from: "Lalbagh",
        to: "MTR Heritage Dining",
        durationMinutes: 5,
        mode: "Walking (350m)"
      }
    ]
  },
  "Goa": {
    destination: "Goa",
    country: "India",
    startingLocation: "Mumbai",
    defaultDays: 3,
    imageUrl: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=900&auto=format&fit=crop&q=80",
    tagline: "Golden Sands, Portuguese Heritage & Sunset Cruises",
    fixedBookings: [
      {
        id: "fb-g1",
        type: "flight",
        title: "IndiGo 6E-241 (BOM to GOI)",
        date: "2026-08-20",
        startTime: "07:30",
        endTime: "08:50",
        location: "Dabolim International Airport",
        details: "Confirmed flight touch-down at 08:50 AM. Airport cab booked."
      },
      {
        id: "fb-g2",
        type: "hotel",
        title: "Taj Fort Aguada Resort Check-in (Live Rate ₹14,500/nt)",
        date: "2026-08-20",
        startTime: "12:00",
        endTime: "13:00",
        location: "Sinquerim Beach, Candolim",
        details: "Sea-facing heritage room check-in. Live pricing guaranteed."
      }
    ],
    realPlaces: [
      {
        id: "pg-1",
        name: "Basilica of Bom Jesus",
        category: "Culture",
        rating: 4.7,
        address: "Old Goa, Goa 403402",
        openingHours: "09:00 - 18:30",
        durationMinutes: 90
      },
      {
        id: "pg-2",
        name: "Aguada Fort & Lighthouse",
        category: "Sightseeing",
        rating: 4.6,
        address: "Candolim, Goa 403515",
        openingHours: "09:30 - 17:30",
        durationMinutes: 90
      },
      {
        id: "pg-3",
        name: "Fisherman's Wharf",
        category: "Dining",
        rating: 4.8,
        address: "Mobor Beach, Cavelossim",
        openingHours: "12:00 - 23:00",
        durationMinutes: 90
      },
      {
        id: "pg-4",
        name: "Palolem Beach & Kayaking",
        category: "Sightseeing",
        rating: 4.8,
        address: "Canacona, South Goa",
        openingHours: "06:00 - 20:00",
        durationMinutes: 180
      }
    ],
    realWeather: [
      {
        date: "2026-08-20",
        condition: "Warm & Breezy",
        temperature: "30°C / 24°C",
        advice: "Coastal tropical warmth. High SPF sunscreen advised."
      },
      {
        date: "2026-08-21",
        condition: "Sunny Skies",
        temperature: "31°C / 25°C",
        advice: "Perfect day for watersports and sunset dining."
      }
    ],
    realTravelTimes: [
      {
        from: "Dabolim Airport",
        to: "Taj Fort Aguada",
        durationMinutes: 50,
        mode: "Prepaid Taxi"
      },
      {
        from: "Aguada Fort",
        to: "Fisherman's Wharf",
        durationMinutes: 45,
        mode: "Private Chauffeur"
      }
    ]
  },
  "Tokyo": {
    destination: "Tokyo",
    country: "Japan",
    startingLocation: "San Francisco",
    defaultDays: 4,
    imageUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=900&auto=format&fit=crop&q=80",
    tagline: "Futuristic Megacity, Serene Temples & World-Class Gastronomy",
    fixedBookings: [
      {
        id: "fb-t1",
        type: "flight",
        title: "ANA NH007 (SFO to HND)",
        date: "2026-08-20",
        startTime: "14:15",
        endTime: "15:30",
        location: "Haneda International Airport (HND)",
        details: "Confirmed landing & Suica transit card pick-up."
      },
      {
        id: "fb-t2",
        type: "hotel",
        title: "Hotel Gracery Shinjuku Check-in (Live Rate ¥24,000/nt)",
        date: "2026-08-20",
        startTime: "17:00",
        endTime: "17:45",
        location: "Kabukicho, Shinjuku, Tokyo",
        details: "Confirmed room reservation with Godzilla terrace view."
      }
    ],
    realPlaces: [
      {
        id: "pt-1",
        name: "Meiji Jingu Shrine & Forest",
        category: "Culture",
        rating: 4.8,
        address: "Shibuya City, Tokyo",
        openingHours: "06:00 - 18:00",
        durationMinutes: 90
      },
      {
        id: "pt-2",
        name: "teamLab Borderless Digital Art",
        category: "Sightseeing",
        rating: 4.9,
        address: "Azabudai Hills, Tokyo",
        openingHours: "10:00 - 21:00",
        durationMinutes: 150
      },
      {
        id: "pt-3",
        name: "Tsukiji Outer Seafood Market",
        category: "Dining",
        rating: 4.7,
        address: "Chuo City, Tokyo",
        openingHours: "06:00 - 14:00",
        durationMinutes: 90
      },
      {
        id: "pt-4",
        name: "Senso-ji Temple & Nakamise Street",
        category: "Culture",
        rating: 4.8,
        address: "Asakusa, Taito City, Tokyo",
        openingHours: "06:00 - 17:00",
        durationMinutes: 120
      }
    ],
    realWeather: [
      {
        date: "2026-08-20",
        condition: "Clear & Sunny",
        temperature: "29°C / 23°C",
        advice: "Summer temperatures. Metro is air-conditioned."
      },
      {
        date: "2026-08-21",
        condition: "Partly Cloudy",
        temperature: "28°C / 22°C",
        advice: "Pleasant city walking weather."
      }
    ],
    realTravelTimes: [
      {
        from: "Haneda Airport",
        to: "Shinjuku Hotel",
        durationMinutes: 42,
        mode: "Tokyo Monorail + JR Yamanote Line"
      },
      {
        from: "Meiji Shrine",
        to: "Shibuya Crossing",
        durationMinutes: 12,
        mode: "Walking (900m)"
      }
    ]
  },
  "Paris": {
    destination: "Paris",
    country: "France",
    startingLocation: "London",
    defaultDays: 3,
    imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=900&auto=format&fit=crop&q=80",
    tagline: "The City of Light, Architectural Wonders & Haute Cuisine",
    fixedBookings: [
      {
        id: "fb-p1",
        type: "train",
        title: "Eurostar High-Speed (St Pancras to Gare du Nord)",
        date: "2026-08-20",
        startTime: "08:01",
        endTime: "11:20",
        location: "Paris Gare du Nord",
        details: "Standard Premier Coach 07. Scheduled terminal entry 11:20 AM."
      },
      {
        id: "fb-p2",
        type: "hotel",
        title: "Hôtel Le Relais Saint-Germain (Live Rate €280/nt)",
        date: "2026-08-20",
        startTime: "12:30",
        endTime: "13:15",
        location: "6th Arrondissement, Saint-Germain-des-Prés",
        details: "Confirmed boutique suite check-in with live rates."
      }
    ],
    realPlaces: [
      {
        id: "pp-1",
        name: "Musée du Louvre & Tuileries",
        category: "Culture",
        rating: 4.8,
        address: "Rue de Rivoli, 75001 Paris",
        openingHours: "09:00 - 18:00",
        durationMinutes: 180
      },
      {
        id: "pp-2",
        name: "Eiffel Tower & Champ de Mars",
        category: "Sightseeing",
        rating: 4.7,
        address: "Champ de Mars, 7th Arrondissement",
        openingHours: "09:00 - 23:45",
        durationMinutes: 120
      },
      {
        id: "pp-3",
        name: "Café de Flore",
        category: "Dining",
        rating: 4.5,
        address: "172 Bd Saint-Germain, 75006 Paris",
        openingHours: "07:30 - 01:30",
        durationMinutes: 60
      }
    ],
    realWeather: [
      {
        date: "2026-08-20",
        condition: "Sunny & Mild",
        temperature: "24°C / 16°C",
        advice: "Gorgeous Parisian summer weather. Perfect for terrace dining."
      }
    ],
    realTravelTimes: [
      {
        from: "Gare du Nord",
        to: "Saint-Germain Hotel",
        durationMinutes: 18,
        mode: "Metro Line 4"
      }
    ]
  },
  "Dubai": {
    destination: "Dubai",
    country: "UAE",
    startingLocation: "New Delhi",
    defaultDays: 3,
    imageUrl: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&auto=format&fit=crop&q=80",
    tagline: "Futuristic Marvels, Desert Escapes & Luxury Shopping",
    fixedBookings: [
      {
        id: "fb-d1",
        type: "flight",
        title: "Emirates EK511 (DEL to DXB)",
        date: "2026-08-20",
        startTime: "10:30",
        endTime: "13:00",
        location: "Dubai International Airport Terminal 3",
        details: "Confirmed Emirates flight arrival 13:00."
      }
    ],
    realPlaces: [
      {
        id: "pd-1",
        name: "Burj Khalifa & Dubai Mall Fountain",
        category: "Sightseeing",
        rating: 4.8,
        address: "Downtown Dubai",
        openingHours: "08:30 - 23:00",
        durationMinutes: 150
      },
      {
        id: "pd-2",
        name: "Museum of the Future",
        category: "Culture",
        rating: 4.7,
        address: "Sheikh Zayed Road, Trade Centre",
        openingHours: "10:00 - 19:30",
        durationMinutes: 120
      }
    ],
    realWeather: [
      {
        date: "2026-08-20",
        condition: "Sunny & Warm",
        temperature: "36°C / 28°C",
        advice: "Indoor attractions air-conditioned. Evening desert safaris recommended."
      }
    ],
    realTravelTimes: [
      {
        from: "DXB Airport",
        to: "Downtown Dubai",
        durationMinutes: 20,
        mode: "Dubai Metro Red Line"
      }
    ]
  },
  "Bali": {
    destination: "Bali",
    country: "Indonesia",
    startingLocation: "Singapore",
    defaultDays: 4,
    imageUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900&auto=format&fit=crop&q=80",
    tagline: "Emerald Rice Terraces, Sacred Water Temples & Coastal Surf",
    fixedBookings: [
      {
        id: "fb-b1",
        type: "flight",
        title: "Singapore Airlines SQ944 (SIN to DPS)",
        date: "2026-08-20",
        startTime: "09:15",
        endTime: "12:05",
        location: "Ngurah Rai International Airport (Denpasar)",
        details: "Confirmed arrival & pre-arranged villa chauffeur."
      }
    ],
    realPlaces: [
      {
        id: "pb-1",
        name: "Tegallalang Rice Terraces",
        category: "Sightseeing",
        rating: 4.6,
        address: "Ubud, Gianyar, Bali",
        openingHours: "07:00 - 18:00",
        durationMinutes: 120
      },
      {
        id: "pb-2",
        name: "Uluwatu Temple & Sunset Kecak Dance",
        category: "Culture",
        rating: 4.8,
        address: "Pecatu, South Kuta, Badung",
        openingHours: "07:00 - 19:00",
        durationMinutes: 150
      }
    ],
    realWeather: [
      {
        date: "2026-08-20",
        condition: "Tropical Sun",
        temperature: "29°C / 23°C",
        advice: "Pleasant trade winds. Light linen clothing advised."
      }
    ],
    realTravelTimes: [
      {
        from: "DPS Airport",
        to: "Ubud Villa",
        durationMinutes: 65,
        mode: "Private Chauffeur Car"
      }
    ]
  }
};
