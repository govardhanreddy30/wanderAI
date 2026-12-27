import axios from 'axios';

export interface FlightProvider {
  searchFlights(origin: string, destination: string, departureDate: string, adults: number): Promise<any>;
  createFlightBooking(ticketOffer: any, travelers: any[]): Promise<any>;
  getFlightStatus(flightNumber: string): Promise<any>;
}

export class HybridFlightProvider implements FlightProvider {
  private aviationstackKey: string | undefined;
  private duffelToken: string | undefined;
  private isAviationStackConfigured: boolean = false;
  private isDuffelConfigured: boolean = false;

  constructor() {
    this.aviationstackKey = process.env.AVIATIONSTACK_API_KEY;
    this.duffelToken = process.env.DUFFEL_ACCESS_TOKEN;

    if (this.aviationstackKey && this.aviationstackKey !== "your_key_here" && this.aviationstackKey?.trim() !== "") {
      this.isAviationStackConfigured = true;
    }
    if (this.duffelToken && this.duffelToken !== "your_token_here" && this.duffelToken?.trim() !== "") {
      this.isDuffelConfigured = true;
    }
  }

  async searchFlights(origin: string, destination: string, departureDate: string, adults: number = 1) {
    // We use Duffel for searching actual bookable flights/offers
    if (!this.isDuffelConfigured) {
      return {
        success: false,
        error: "Live booking service not configured",
        message: "Please supply DUFFEL_ACCESS_TOKEN in your environment.",
        errorCode: "PROVIDER_NOT_CONFIGURED"
      };
    }

    try {
      const response = await axios.post(
        "https://api.duffel.com/air/offer_requests",
        {
          data: {
            slices: [{ origin, destination, departure_date: departureDate }],
            passengers: Array(adults).fill({ type: "adult" }),
            cabin_class: "economy",
          },
        },
        {
          headers: {
            "Authorization": `Bearer ${this.duffelToken}`,
            "Duffel-Version": "v1",
            "Content-Type": "application/json",
          },
        }
      );

      const offers = response.data.data.offers || [];
      // Map Duffel format to a simplified format for the UI
      const tickets = offers.map((offer: any) => ({
        id: offer.id,
        type: 'flight',
        providerName: offer.owner.name,
        departureTime: offer.slices[0].segments[0].departing_at,
        arrivalTime: offer.slices[0].segments[offer.slices[0].segments.length - 1].arriving_at,
        duration: offer.slices[0].duration,
        priceInr: parseFloat(offer.total_amount) * (offer.total_currency === 'INR' ? 1 : 90), // Rough conversion if not INR
        currency: offer.total_currency,
        rawOffer: offer
      }));

      return { success: true, tickets };
    } catch (error: any) {
      console.error("Duffel search error:", error.response?.data || error.message);
      return { success: false, error: "Failed to fetch live flights via Duffel" };
    }
  }

  async createFlightBooking(ticketOffer: any, travelers: any[]) {
    if (!this.isDuffelConfigured) return { success: false, error: "Duffel engine not active" };

    try {
      const offerId = ticketOffer.id || (ticketOffer.rawOffer && ticketOffer.rawOffer.id);

      const response = await axios.post(
        "https://api.duffel.com/air/orders",
        {
          data: {
            selected_offers: [offerId],
            passengers: travelers.map((t: any, idx: number) => ({
              id: t.id || `passenger_${idx}`,
              type: "adult",
              given_name: t.firstName,
              family_name: t.lastName,
              gender: t.gender || "m",
              title: t.title || "mr",
              born_on: t.birthDate || "1990-01-01",
              email: t.email,
              phone_number: t.phone
            })),
            type: "instant",
          },
        },
        {
          headers: {
            "Authorization": `Bearer ${this.duffelToken}`,
            "Duffel-Version": "v1",
            "Content-Type": "application/json",
          },
        }
      );

      return {
        success: true,
        booking: response.data.data,
        pnr: response.data.data.booking_reference
      };
    } catch (error: any) {
      console.error("Duffel booking error:", error.response?.data || error.message);
      return { success: false, error: "Flight booking failed at provider" };
    }
  }

  async getFlightStatus(flightNumber: string) {
    if (!this.isAviationStackConfigured) {
      return { success: false, error: "AviationStack not configured" };
    }
    try {
      const url = `http://api.aviationstack.com/v1/flights?access_key=${this.aviationstackKey}&flight_iata=${flightNumber}`;
      const response = await axios.get(url);
      return { success: true, data: response.data.data?.[0] };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}
