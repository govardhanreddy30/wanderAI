import axios from 'axios';

export interface RoutingProvider {
  calculateRoute(origin: string, destination: string): Promise<any>;
  calculateDistance(origin: string, destination: string): Promise<any>;
  calculateTravelTime(origin: string, destination: string): Promise<any>;
}

export class OSRMRoutingProvider implements RoutingProvider {
  private osrmBaseUrl = "https://router.project-osrm.org/route/v1/driving";

  // Coordinates helper (could extend to geocoding, but expects "lng,lat;lng,lat")
  async calculateRouteCoords(originLngLat: string, destLngLat: string) {
    try {
      const url = `${this.osrmBaseUrl}/${originLngLat};${destLngLat}?overview=full&geometries=geojson`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'SmartTripPlannerApp/1.0' } });
      if (response.data && response.data.routes && response.data.routes.length > 0) {
        return { success: true, route: response.data.routes[0] };
      }
      return { success: false, error: "No route found" };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async calculateRoute(origin: string, destination: string) {
    // Treat origin/destination as lat,lng strings or fallback gracefully
    try {
      const url = `${this.osrmBaseUrl}/${origin};${destination}?overview=full&geometries=geojson`;
      const response = await axios.get(url, { headers: { 'User-Agent': 'SmartTripPlannerApp/1.0' } });
      return { success: true, data: response.data.routes };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async calculateDistance(origin: string, destination: string) {
    const res = await this.calculateRoute(origin, destination);
    if (res.success && res.data && res.data.length > 0) {
      return { success: true, distanceKm: res.data[0].distance / 1000 };
    }
    return { success: false, distanceKm: 0, error: res.error };
  }

  async calculateTravelTime(origin: string, destination: string) {
    const res = await this.calculateRoute(origin, destination);
    if (res.success && res.data && res.data.length > 0) {
      return { success: true, durationMinutes: res.data[0].duration / 60 };
    }
    return { success: false, durationMinutes: 0, error: res.error };
  }
}
