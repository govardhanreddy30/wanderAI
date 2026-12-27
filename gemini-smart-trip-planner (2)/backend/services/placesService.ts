import { OSMPlaceProvider } from '../providers/PlaceProvider';

export class PlacesService {
    private provider: OSMPlaceProvider;

    constructor() {
        this.provider = new OSMPlaceProvider();
    }

    async getNearbyLocations(destination: string, type: string) {
        const result = await this.provider.searchPlaces(type, destination);
        if (result.success) {
            return result.data;
        }
        return [];
    }
}
