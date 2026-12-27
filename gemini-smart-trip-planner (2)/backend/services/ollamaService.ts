import axios from 'axios';

export class OllamaService {
    private host: string;
    private model: string;

    constructor() {
        let raw = process.env.OLLAMA_HOST || "http://localhost:11434";
        if (raw.includes("0.0.0.0")) raw = raw.replace("0.0.0.0", "localhost");
        if (!raw.startsWith("http://") && !raw.startsWith("https://")) raw = `http://${raw}`;
        this.host = raw;
        this.model = process.env.OLLAMA_MODEL || "qwen3:4b";
    }

    async checkStatus() {
        try {
            const response = await axios.get(`${this.host}/api/tags`, { timeout: 2000 });
            const models = response.data.models || [];
            const isModelLoaded = models.some((m: any) => m.name.startsWith(this.model.split(':')[0]));

            return {
                running: true,
                ollamaRunning: true,
                connected: true,
                model: this.model,
                isModelLoaded
            };
        } catch (error) {
            return { running: false, ollamaRunning: false, connected: false, error: "Ollama server unreachable." };
        }
    }

    async generateStructuredItinerary(params: any) {
        const systemPrompt = `You are a professional AI Travel Planner. Generate detailed, realistic itineraries based on user preferences.
        Return ONLY valid JSON. If information is unavailable for a field, use "Information unavailable — please verify before visiting."
        Do not invent places or prices.`;

        const prompt = params.customPrompt || `
            Generate a detailed ${params.numberOfDays}-day travel itinerary from ${params.startingLocation} to ${params.destination}.
            Trip Details:
            - Travelers: ${params.numberOfTravelers || 1} (${params.travelCompanion})
            - Budget Level: ${params.budgetPreference} (Target: ${params.customBudget || 'Standard'})
            - Interests: ${(params.interests || []).join(", ")}
            - Food Preference: ${params.foodPreference || 'Any'}
            - Transport: ${params.transportPreference || 'Public Transport'}

            For EVERY day, generate:
            - "dayNumber": integer
            - "date": "${params.travelDateStr || 'TBD'}"
            - "dayTitle": string (e.g. Day 1: Exploring historical ${params.destination})
            - "schedule": array of activity objects:
                {
                    "time": "09:00 AM",
                    "place": "Specific Name",
                    "description": "Short details",
                    "bestTime": "Ideal visit window",
                    "openingHours": "e.g. 9 AM - 6 PM",
                    "entryFee": "e.g. ₹100 or Free",
                    "duration": "e.g. 2 hours",
                    "distance": "Distance from previous in km",
                    "travelTime": "Time from previous",
                    "transport": "Recommended mode",
                    "type": "Attraction", "Meal", or "Transport",
                    "restaurantsNearby": ["Name 1", "Name 2"],
                    "famousLocalFood": "Item to try",
                    "lunchRecommendation": "Specific place for lunch",
                    "dinnerRecommendation": "Specific place for dinner",
                    "activityCost": "Estimated cost in ₹",
                    "transportCost": "Estimated cost in ₹"
                }

            Include:
            - "summary": A professional overview of the trip.
            - "estimatedTotal": Overall cost estimate string.
            - "budgetBreakdown": {
                "accommodation": "₹...",
                "transportation": "₹...",
                "food": "₹...",
                "activities": "₹...",
                "other": "₹...",
                "remaining": "₹..."
            }
            - "hiddenGems": [ { "name": "...", "why": "...", "tip": "..." } ]

            Return structure exactly like this JSON:
            {
                "summary": "...",
                "estimatedTotal": "...",
                "budgetBreakdown": { ... },
                "itinerary": [ { "dayNumber": 1, "date": "...", "dayTitle": "...", "schedule": [ ... ] } ],
                "hiddenGems": [ ... ]
            }
        `;

        try {
            const response = await axios.post(`${this.host}/api/chat`, {
                model: this.model,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: prompt }
                ],
                format: "json",
                stream: false,
                options: {
                    temperature: 0.7,
                    num_predict: 4096
                }
            }, { timeout: 120000 });

            const content = response.data.message.content;
            return JSON.parse(content);
        } catch (error: any) {
            console.error("Ollama JSON Generation Error:", error.message);
            throw new Error("Local AI failed to generate a valid itinerary. Ensure Ollama is running qwen3:4b.");
        }
    }

    async chat(message: string, context: any) {
        try {
            const response = await axios.post(`${this.host}/api/chat`, {
                model: this.model,
                messages: [
                    { role: "system", content: "You are WanderAI, a professional travel assistant." },
                    { role: "user", content: `Context: ${JSON.stringify(context)}\n\nQuestion: ${message}` }
                ],
                stream: false
            }, { timeout: 20000 });

            return response.data.message.content;
        } catch (error) {
            return "WanderAI local service is currently offline.";
        }
    }
}
