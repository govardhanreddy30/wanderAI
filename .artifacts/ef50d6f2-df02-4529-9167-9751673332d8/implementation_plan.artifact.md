# WanderAI – Live Data Integration & Production Roadmap

This implementation plan outlines the required APIs, external services, configuration steps, and architectural changes needed to transition WanderAI from simulated/AI-generated travel data to fully operational live data (Weather, Flights, Hotels, and Maps).

## Required APIs & External Services

| Feature | Recommended API / Service | Free Tier / Pricing | Purpose |
|---|---|---|---|
| **Live Weather** | **OpenWeatherMap API** (`/data/2.5/forecast`) | Free tier (60 calls/min) | Real-time weather forecasts for trip destinations |
| **Live Hotels & Pricing** | **Booking.com API** (via RapidAPI) or **Amadeus Hotel Search API** | Free trial available | Live hotel availability, pricing, ratings, and booking links |
| **Live Flights & Comparison** | **Amadeus Self-Service Flight Offers API** or **Skyscanner API** (via RapidAPI) | Free test environment | Live flight search, pricing, and airline routes |
| **Live Maps & Places** | **Google Maps SDK for Android & Places API** | Google Cloud free credit ($200/mo) | Interactive maps, place autocomplete, and navigation |

---

## Proposed Implementation Plan

### Component 1: Live Weather Service Integration
- **API**: OpenWeatherMap
- **Implementation**:
  - Add `OpenWeatherService.kt` using OkHttp to fetch 5-day / 3-hour forecasts for trip destinations.
  - Display live weather conditions, temperature, and icons in itinerary results.

### Component 2: Live Hotel Booking & Pricing Integration
- **API**: Amadeus Hotel Search API / Booking.com via RapidAPI
- **Implementation**:
  - Add `HotelService.kt` to query hotels by city code / geocode.
  - Display real hotel cards with live nightly rates and direct booking links in the trip planner result screen.

### Component 3: Live Flight Search Integration
- **API**: Amadeus Flight Offers API
- **Implementation**:
  - Add `FlightService.kt` to search flights between starting location and destination.
  - Display flight options with airlines, duration, and estimated pricing.

### Component 4: Google Maps & Navigation Integration
- **API**: Google Maps Android SDK & Directions API
- **Implementation**:
  - Replace static placeholders with interactive `MapView` / `SupportMapFragment`.
  - Draw route polylines and provide turn-by-turn navigation intents.

---

## Configuration Requirements (Manual Setup)

1. **API Keys Setup**:
   - Register for free API keys on OpenWeatherMap, Amadeus for Developers, and Google Cloud Console.
   - Store API keys securely in `local.properties` (e.g., `OPENWEATHER_API_KEY`, `AMADEUS_API_KEY`, `MAPS_API_KEY`) and reference them via `BuildConfig`. Never hardcode keys in source files.

2. **Firebase Console Configuration**:
   - Ensure Firebase Authentication (Email/Password & Google Sign-In) and Cloud Firestore are active.
   - Deploy production Firestore Security Rules enforcing user UID data isolation.
