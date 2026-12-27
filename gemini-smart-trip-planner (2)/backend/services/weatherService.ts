import axios from 'axios';

export class WeatherService {
    async getWeather(lat: number, lon: number) {
        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
            const response = await axios.get(url);
            return {
                success: true,
                current: response.data.current,
                daily: response.data.daily,
                source: "Open-Meteo"
            };
        } catch (error) {
            console.error("Weather Service Error:", error);
            return { success: false, message: "Weather data unavailable" };
        }
    }
}
