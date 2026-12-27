import Amadeus from 'amadeus';

export class FlightProvider {
  private amadeus: any;
  private isConfigured: boolean = false;

  constructor() {
    if (process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET) {
      this.amadeus = new Amadeus({
        clientId: process.env.AMADEUS_CLIENT_ID,
        clientSecret: process.env.AMADEUS_CLIENT_SECRET
      });
      this.isConfigured = true;
    } else {
      console.warn("Amadeus API keys missing. FlightProvider will return unavailable states.");
    }
  }

  async searchFlights(origin: string, destination: string, departureDate: string, adults: number) {
    if (!this.isConfigured) {
      return { success: false, error: "Live availability currently unavailable", errorCode: "PROVIDER_NOT_CONFIGURED" };
    }
    try {
      const response = await this.amadeus.shopping.flightOffersSearch.get({
        originLocationCode: origin,
        destinationLocationCode: destination,
        departureDate: departureDate,
        adults: adults,
        max: 10
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      console.error("Flight search error:", error);
      return { success: false, error: "Failed to fetch live flights", details: error.message };
    }
  }

  async getFlightDetails(flightId: string) {
    // Note: In Amadeus, you usually don't fetch by ID post-search unless you stored the offer. 
    // This stub represents where you would fetch details for a specific flight if your architecture requires it.
    return { success: false, error: "Method not directly supported without offer context in Amadeus" };
  }

  async revalidateFlight(flightOffer: any) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      const response = await this.amadeus.shopping.flightOffers.pricing.post({
        data: {
          type: 'flight-offers-pricing',
          flightOffers: [flightOffer]
        }
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: "Price revalidation failed", details: error.message };
    }
  }

  async createFlightBooking(flightOffer: any, travelers: any[]) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      // Step 1: Revalidate Price (Critical Rule)
      const pricingResponse = await this.revalidateFlight(flightOffer);
      if (!pricingResponse.success) {
         throw new Error("Flight price or availability changed. Cannot proceed with booking.");
      }

      // Step 2: Create Booking Order
      const response = await this.amadeus.booking.flightOrders.post({
        data: {
          type: 'flight-order',
          flightOffers: [pricingResponse.data.flightOffers[0]],
          travelers: travelers
        }
      });
      
      // Never generate fake PNRs. Return the real provider reference.
      return { success: true, data: response.data, pnr: response.data.associatedRecords[0].reference };
    } catch (error: any) {
      console.error("Flight booking error:", error);
      return { success: false, error: "Failed to create live booking", details: error.message };
    }
  }

  async getFlightBooking(bookingId: string) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      const response = await this.amadeus.booking.flightOrder(bookingId).get();
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: "Failed to retrieve booking", details: error.message };
    }
  }

  async cancelFlightBooking(bookingId: string) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      const response = await this.amadeus.booking.flightOrder(bookingId).delete();
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: "Failed to cancel booking", details: error.message };
    }
  }
}
