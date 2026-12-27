import Amadeus from 'amadeus';

export interface HotelProvider {
  searchHotels(cityCode: string, checkInDate: string, checkOutDate: string, guests: number): Promise<any>;
  getHotelDetails(hotelId: string): Promise<any>;
  getRoomAvailability(hotelId: string, checkInDate: string, checkOutDate: string): Promise<any>;
  revalidateHotel(hotelOfferId: string): Promise<any>;
  createHotelBooking(hotelOfferId: string, guests: any[], paymentDetails: any): Promise<any>;
  getBooking(bookingId: string): Promise<any>;
  cancelBooking(bookingId: string): Promise<any>;
}

export class AmadeusHotelProvider implements HotelProvider {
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
      console.warn("Amadeus API keys missing. HotelProvider will return unavailable states.");
    }
  }

  async searchHotels(cityCode: string, checkInDate: string, checkOutDate: string, guests: number) {
    if (!this.isConfigured) {
      return { success: false, error: "Live availability currently unavailable", errorCode: "PROVIDER_NOT_CONFIGURED" };
    }
    try {
      // 1. Get hotels by city
      const hotelsResponse = await this.amadeus.referenceData.locations.hotels.byCity.get({
        cityCode: cityCode
      });
      const hotelIds = hotelsResponse.data.slice(0, 10).map((h: any) => h.hotelId);

      if (hotelIds.length === 0) {
        return { success: true, data: [] };
      }

      // 2. Get live multi-hotel offers
      const offersResponse = await this.amadeus.shopping.hotelOffersSearch.get({
        hotelIds: hotelIds.join(','),
        adults: guests,
        checkInDate: checkInDate,
        checkOutDate: checkOutDate
      });

      return { success: true, data: offersResponse.data };
    } catch (error: any) {
      console.error("Hotel search error:", error);
      return { success: false, error: "Failed to fetch live hotels", details: error.message };
    }
  }

  async getHotelDetails(hotelId: string) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      const response = await this.amadeus.referenceData.location.hotel.get({
        hotelId: hotelId
      });
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async getRoomAvailability(hotelId: string, checkInDate: string, checkOutDate: string) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      const response = await this.amadeus.shopping.hotelOffersSearch.get({
        hotelIds: hotelId,
        checkInDate: checkInDate,
        checkOutDate: checkOutDate
      });
      return { success: true, data: response.data?.[0]?.offers || [] };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async revalidateHotel(hotelOfferId: string) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      const response = await this.amadeus.shopping.hotelOfferSearch(hotelOfferId).get();
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, error: "Hotel offer revalidation failed", details: error.message };
    }
  }

  async createHotelBooking(hotelOfferId: string, guests: any[], paymentDetails: any) {
    if (!this.isConfigured) return { success: false, error: "Live availability currently unavailable" };
    try {
      // Revalidate prior to actual booking operation
      const reval = await this.revalidateHotel(hotelOfferId);
      if (!reval.success) {
        throw new Error("Hotel room pricing or availability has changed. Please refresh.");
      }

      const response = await this.amadeus.booking.hotelBookings.post({
        data: {
          offerId: hotelOfferId,
          guests: guests,
          payments: [paymentDetails]
        }
      });
      return { success: true, data: response.data, pnr: response.data.associatedRecords?.[0]?.reference || "CONFIRMED" };
    } catch (error: any) {
      console.error("Hotel booking error:", error);
      return { success: false, error: "Failed to create live hotel booking", details: error.message };
    }
  }

  async getBooking(bookingId: string) {
    return { success: false, error: "Method not supported directly via current provider API" };
  }

  async cancelBooking(bookingId: string) {
    return { success: false, error: "Method not supported directly via current provider API" };
  }
}
