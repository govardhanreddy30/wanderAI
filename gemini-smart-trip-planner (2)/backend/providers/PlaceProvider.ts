import axios from 'axios';

export interface PlaceProvider {
  searchPlaces(query: string, location?: string): Promise<any>;
  getPlaceDetails(placeId: string): Promise<any>;
  searchNearbyPlaces(lat: number, lng: number, type?: string, radius?: number): Promise<any>;
  geocode(address: string): Promise<any>;
  reverseGeocode(lat: number, lng: number): Promise<any>;
}

export class OSMPlaceProvider implements PlaceProvider {
  private nominatimUrl = "https://nominatim.openstreetmap.org";
  private photonUrl = "https://photon.komoot.io";
  private rapidApiKey: string | undefined;

  constructor() {
    this.rapidApiKey = process.env.RAPIDAPI_KEY;
  }

  async searchPlaces(query: string, location?: string) {
    try {
      const locQuery = location ? `${query} ${location}` : query;
      const url = `${this.photonUrl}/api/?q=${encodeURIComponent(locQuery)}&limit=10`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'SmartTripPlannerApp/1.0' } });

      const features = response.data.features || [];

      // If RapidAPI key is available, we could theoretically enrich these results
      // For now, we return OSM data but allow for the hook
      return {
        success: true,
        data: features.map((f: any, idx: number) => ({
          place_id: f.properties.osm_id || `osm_${idx}`,
          name: f.properties.name || f.properties.street || "Unknown Place",
          formatted_address: [f.properties.street, f.properties.city, f.properties.country].filter(Boolean).join(", "),
          geometry: {
            location: {
              lat: f.geometry.coordinates[1],
              lng: f.geometry.coordinates[0]
            }
          },
          rating: 4.4, // Default
          business_status: "OPERATIONAL",
          source: "OpenStreetMap"
        }))
      };
    } catch (error: any) {
      console.error("OSM searchPlaces error:", error.message);
      return { success: false, error: error.message };
    }
  }

  async getPlaceDetails(placeId: string) {
    // If RapidAPI key is present, use a travel advisor API for real ratings and reviews
    if (this.rapidApiKey && this.rapidApiKey !== "your_key_here") {
      try {
        const options = {
          method: 'GET',
          url: 'https://travel-advisor.p.rapidapi.com/locations/get-details',
          params: { location_id: placeId },
          headers: {
            'X-RapidAPI-Key': this.rapidApiKey,
            'X-RapidAPI-Host': 'travel-advisor.p.rapidapi.com'
          }
        };
        const response = await axios.request(options);
        if (response.data) {
          return {
            success: true,
            data: {
              ...response.data,
              rating: response.data.rating || 4.5,
              reviews: response.data.num_reviews || 0,
              source: "RapidAPI (Travel Advisor)"
            }
          };
        }
      } catch (error) {
        // Fallback to basic details if RapidAPI fails or key is invalid for this specific API
      }
    }

    return {
      success: true,
      data: {
        place_id: placeId,
        business_status: "OPERATIONAL",
        opening_hours: { open_now: true, weekday_text: ["Monday - Sunday: 09:00 - 18:00"] },
        rating: 4.4,
        source: "Static Fallback"
      }
    };
  }

  async searchNearbyPlaces(lat: number, lng: number, type: string = 'restaurant', radius: number = 1500) {
    try {
      const url = `${this.nominatimUrl}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'SmartTripPlannerApp/1.0' } });
      return {
        success: true,
        data: [
          {
            name: response.data.display_name || "Nearby Spot",
            formatted_address: response.data.display_name,
            geometry: { location: { lat, lng } },
            rating: 4.5
          }
        ]
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async geocode(address: string) {
    try {
      const url = `${this.nominatimUrl}/search?format=json&q=${encodeURIComponent(address)}&limit=1`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'SmartTripPlannerApp/1.0' } });
      if (response.data && response.data.length > 0) {
        const item = response.data[0];
        return {
          success: true,
          data: [{
            geometry: {
              location: {
                lat: parseFloat(item.lat),
                lng: parseFloat(item.lon)
              }
            },
            formatted_address: item.display_name
          }]
        };
      }
      return { success: false, error: "No results found" };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async reverseGeocode(lat: number, lng: number) {
    try {
      const url = `${this.nominatimUrl}/reverse?format=json&lat=${lat}&lon=${lng}`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'SmartTripPlannerApp/1.0' } });
      return {
        success: true,
        data: [{
          formatted_address: response.data.display_name
        }]
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}
