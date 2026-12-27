export interface BusProvider {
  searchBuses(origin: string, destination: string, travelDate: string): Promise<any>;
  getBusDetails(busId: string): Promise<any>;
  getSeatLayout(busId: string): Promise<any>;
  lockSeats(busId: string, seats: string[]): Promise<any>;
  createBooking(busId: string, seats: string[], travelers: any[]): Promise<any>;
  getBooking(bookingId: string): Promise<any>;
  cancelBooking(bookingId: string): Promise<any>;
}

export class AmadeusBusProvider implements BusProvider {
  // Amadeus focuses primarily on Flights and Hotels. Since a separate Bus credential
  // is configured as optional, we handle states where no live bus connector is active.
  async searchBuses(origin: string, destination: string, travelDate: string) {
    return {
      success: false,
      error: "Live availability currently unavailable",
      message: "No live Bus partner API is currently configured for this region.",
      errorCode: "PROVIDER_NOT_CONFIGURED"
    };
  }

  async getBusDetails(busId: string) {
    return { success: false, error: "Live availability currently unavailable" };
  }

  async getSeatLayout(busId: string) {
    return { success: false, error: "Live availability currently unavailable" };
  }

  async lockSeats(busId: string, seats: string[]) {
    return { success: false, error: "Live availability currently unavailable" };
  }

  async createBooking(busId: string, seats: string[], travelers: any[]) {
    return { success: false, error: "Live availability currently unavailable" };
  }

  async getBooking(bookingId: string) {
    return { success: false, error: "Live availability currently unavailable" };
  }

  async cancelBooking(bookingId: string) {
    return { success: false, error: "Live availability currently unavailable" };
  }
}
