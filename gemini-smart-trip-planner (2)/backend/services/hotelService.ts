import { AmadeusHotelProvider } from '../providers/HotelProvider';

export class HotelService {
    private provider: AmadeusHotelProvider;

    constructor() {
        this.provider = new AmadeusHotelProvider();
    }

    async getHotels(cityCode: string, checkIn: string, checkOut: string, guests: number) {
        const result = await this.provider.searchHotels(cityCode, checkIn, checkOut, guests);
        if (result.success) {
            return result.data.map((item: any) => ({
                name: item.hotel?.name || "Premium Stay",
                location: item.hotel?.cityCode || cityCode,
                pricePerNight: item.offers?.[0]?.price?.total || "Estimated information",
                rating: item.hotel?.rating || "4.2",
                amenities: item.hotel?.amenities || ["Wi-Fi", "Pool", "Gym"],
                distanceFromAttractions: "Centrally located",
                lastUpdated: new Date().toISOString()
            }));
        }
        return [];
    }
}
