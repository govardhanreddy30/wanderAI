import { HybridFlightProvider } from '../providers/HybridFlightProvider';
import { AmadeusBusProvider } from '../providers/BusProvider';

export class TransportService {
    private flightProvider: HybridFlightProvider;
    private busProvider: AmadeusBusProvider;

    constructor() {
        this.flightProvider = new HybridFlightProvider();
        this.busProvider = new AmadeusBusProvider();
    }

    async searchTransport(origin: string, destination: string, date: string) {
        // Parallel search for flights and buses
        try {
            const [flights, buses] = await Promise.all([
                this.flightProvider.searchFlights(origin, destination, date, 1),
                this.busProvider.searchBusRoutes(origin, destination, date)
            ]);

            return {
                flights: flights.success ? flights.data : [],
                buses: buses.success ? buses.data : [],
                status: "Live data retrieved"
            };
        } catch (error) {
            console.error("Transport Search Error:", error);
            return { flights: [], buses: [], status: "Live transportation information unavailable." };
        }
    }
}
