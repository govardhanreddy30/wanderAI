import axios from 'axios';

export interface MapProvider {
  searchPlaces(query: string, location?: string): Promise<any>;
  getPlaceDetails(placeId: string): Promise<any>;
  geocode(address: string): Promise<any>;
  reverseGeocode(lat: number, lng: number): Promise<any>;
  calculateRoute(origin: string, destination: string): Promise<any>;
  getDistanceMatrix(origins: string[], destinations: string[]): Promise<any>;
  getNearbyPlaces(lat: number, lng: number, type?: string, radius?: number): Promise<any>;
}

export class GoogleMapProvider implements MapProvider {
  private apiKey: string;
  private isConfigured: boolean = false;

  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY || "";
    if (this.apiKey && this.apiKey !== "your_google_maps_api_key") {
      this.isConfigured = true;
    } else {
      console.warn("Google Maps API key missing. MapProvider is in unavailable mode.");
    }
  }

  async searchPlaces(query: string, location?: string) {
    if (!this.isConfigured) return { success: false, error: "Maps Provider not configured" };
    try {
      const locationParam = location ? `&locationbias=textquery:${encodeURIComponent(location)}` : "";
      const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}${locationParam}&key=${this.apiKey}`;
      const response = await axios.get(url);
      return { success: true, data: response.data.results };
    } catch (error: any) {
      console.error("Maps searchPlaces error:", error.message);
      return { success: false, error: error.message };
    }
  }

  async getPlaceDetails(placeId: string) {
    if (!this.isConfigured) return { success: false, error: "Maps Provider not configured" };
    try {
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${this.apiKey}`;
      const response = await axios.get(url);
      return { success: true, data: response.data.result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async geocode(address: string) {
    if (!this.isConfigured) return { success: false, error: "Maps Provider not configured" };
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${this.apiKey}`;
      const response = await axios.get(url);
      return { success: true, data: response.data.results };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async reverseGeocode(lat: number, lng: number) {
    if (!this.isConfigured) return { success: false, error: "Maps Provider not configured" };
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${this.apiKey}`;
      const response = await axios.get(url);
      return { success: true, data: response.data.results };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async calculateRoute(origin: string, destination: string) {
    if (!this.isConfigured) return { success: false, error: "Maps Provider not configured" };
    try {
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&key=${this.apiKey}`;
      const response = await axios.get(url);
      return { success: true, data: response.data.routes };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async getDistanceMatrix(origins: string[], destinations: string[]) {
    if (!this.isConfigured) return { success: false, error: "Maps Provider not configured" };
    try {
      const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origins.map(encodeURIComponent).join('|')}&destinations=${destinations.map(encodeURIComponent).join('|')}&key=${this.apiKey}`;
      const response = await axios.get(url);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async getNearbyPlaces(lat: number, lng: number, type: string = 'restaurant', radius: number = 1500) {
    if (!this.isConfigured) return { success: false, error: "Maps Provider not configured" };
    try {
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=${type}&key=${this.apiKey}`;
      const response = await axios.get(url);
      return { success: true, data: response.data.results };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}
