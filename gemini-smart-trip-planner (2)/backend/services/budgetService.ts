import { OllamaService } from './ollamaService';

export class BudgetService {
    private ai: OllamaService;

    constructor() {
        this.ai = new OllamaService();
    }

    async optimize(itinerary: any, targetBudget: number) {
        const prompt = `
            Current Itinerary: ${JSON.stringify(itinerary)}
            Current Total Cost: ${itinerary.estimatedBudget.total}
            Target Budget: ${targetBudget}

            Suggest specific ways to optimize this trip to fit the budget.
            Return a JSON object with:
            {
                "suggestions": ["suggestion 1", "suggestion 2"],
                "optimizedBudget": { ... updated budget ... },
                "modifiedActivities": [ ... indices of activities to change ... ]
            }
        `;

        try {
            const response = await this.ai.chat(prompt, itinerary);
            // In a real app, we'd parse this JSON. For now, we'll return the AI's suggestions.
            return { success: true, suggestions: response };
        } catch (error) {
            return { success: false, error: "Budget optimization failed." };
        }
    }
}
