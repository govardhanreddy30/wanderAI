export interface AIProvider {
  generateText(prompt: string, systemInstruction?: string): Promise<{ success: boolean; text?: string; error?: string }>;
  generateItinerary(prompt: string, systemInstruction?: string): Promise<{ success: boolean; data?: any; error?: string }>;
  summarize(text: string): Promise<{ success: boolean; summary?: string; error?: string }>;
  recommendPlaces(context: string): Promise<{ success: boolean; places?: any[]; error?: string }>;
  explainTravelOptions(options: any): Promise<{ success: boolean; explanation?: string; error?: string }>;
  parseTravelRequest(requestText: string): Promise<{ success: boolean; parsedData?: any; error?: string }>;
  categorizePlaces(places: any[]): Promise<{ success: boolean; categorized?: any; error?: string }>;
}

export class OllamaProvider implements AIProvider {
  private host: string;
  private model: string;

  constructor(model: string = "llama3.2:3b") {
    let raw = process.env.OLLAMA_HOST || "http://localhost:11434";
    if (raw.includes("0.0.0.0")) raw = raw.replace("0.0.0.0", "localhost");
    if (!raw.startsWith("http://") && !raw.startsWith("https://")) raw = `http://${raw}`;
    this.host = raw;
    this.model = process.env.OLLAMA_MODEL || model;
  }

  async generateText(prompt: string, systemInstruction?: string) {
    try {
      const messages = [];
      if (systemInstruction) {
        messages.push({ role: "system", content: systemInstruction });
      }
      messages.push({ role: "user", content: prompt });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      const resp = await fetch(`${this.host}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          messages,
          stream: false
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!resp.ok) throw new Error(`Ollama error: ${resp.statusText}`);
      const data = await resp.json();
      return { success: true, text: data?.message?.content };
    } catch (error: any) {
      console.error("Ollama generateText error:", error);
      return { success: false, error: error.message };
    }
  }

  async generateItinerary(prompt: string, systemInstruction?: string) {
    try {
      const messages = [];
      if (systemInstruction) {
        messages.push({ role: "system", content: systemInstruction });
      }
      messages.push({ role: "user", content: prompt });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      const resp = await fetch(`${this.host}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          messages,
          format: "json",
          stream: false
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!resp.ok) throw new Error(`Ollama error: ${resp.statusText}`);
      const data = await resp.json();
      return { success: true, data: JSON.parse(data?.message?.content) };
    } catch (error: any) {
      console.error("Ollama generateItinerary error:", error);
      return { success: false, error: error.message };
    }
  }

  async summarize(text: string) {
    const res = await this.generateText(`Summarize the following travel details concisely:\n\n${text}`);
    return { success: res.success, summary: res.text, error: res.error };
  }

  async recommendPlaces(context: string) {
    const res = await this.generateText(`Based on this context, suggest some general categories or vibes of places: ${context}`);
    return { success: res.success, places: res.success ? [{ suggestion: res.text }] : [], error: res.error };
  }

  async categorizePlaces(places: any[]) {
    const prompt = `Categorize the following places into types like 'Sightseeing', 'Dining', 'Nature', 'Culture':\n${JSON.stringify(places)}`;
    const res = await this.generateText(prompt, "You are a travel assistant that categorizes locations.");
    return { success: res.success, categorized: res.text, error: res.error };
  }

  async explainTravelOptions(options: any) {
    return this.generateText(`Explain these travel options concisely:\n${JSON.stringify(options)}`);
  }

  async parseTravelRequest(requestText: string) {
    const prompt = `Parse this travel request into a structured JSON with 'destination', 'origin', 'startDate', 'endDate', 'budget', 'travelers', 'interests'. Request: ${requestText}`;
    const res = await this.generateItinerary(prompt, "Return ONLY valid JSON.");
    return { success: res.success, parsedData: res.data, error: res.error };
  }
}

export class OpenAIProvider implements AIProvider {
  private apiKey: string;
  private model: string;

  constructor(model: string = "gpt-4o-mini") {
    this.apiKey = process.env.AI_API_KEY || "";
    this.model = model;
  }

  async generateText(prompt: string, systemInstruction?: string) {
    try {
      const messages = [];
      if (systemInstruction) messages.push({ role: "system", content: systemInstruction });
      messages.push({ role: "user", content: prompt });

      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          messages
        })
      });

      if (!resp.ok) throw new Error(`OpenAI error: ${resp.statusText}`);
      const data = await resp.json();
      return { success: true, text: data?.choices?.[0]?.message?.content };
    } catch (error: any) {
      console.error("OpenAI generateText error:", error);
      return { success: false, error: error.message };
    }
  }

  async generateItinerary(prompt: string, systemInstruction?: string) {
    try {
      const messages = [];
      if (systemInstruction) messages.push({ role: "system", content: systemInstruction });
      messages.push({ role: "user", content: prompt });

      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          response_format: { type: "json_object" }
        })
      });

      if (!resp.ok) {
        if (resp.status === 429) {
          console.warn("OpenAI API Quota Exceeded (HTTP 429)");
          return { success: false, error: "OpenAI API Quota Exceeded (HTTP 429)" };
        }
        throw new Error(`OpenAI error: ${resp.statusText}`);
      }
      const data = await resp.json();
      const content = data?.choices?.[0]?.message?.content;
      return { success: true, data: JSON.parse(content) };
    } catch (error: any) {
      console.warn("OpenAI generateItinerary issue:", error.message);
      return { success: false, error: error.message };
    }
  }

  async summarize(text: string) {
    const res = await this.generateText(`Summarize the following travel details concisely:\n\n${text}`);
    return { success: res.success, summary: res.text, error: res.error };
  }

  async recommendPlaces(context: string) {
    const res = await this.generateText(`Based on this context, suggest some general categories or vibes of places: ${context}`);
    return { success: res.success, places: res.success ? [{ suggestion: res.text }] : [], error: res.error };
  }

  async categorizePlaces(places: any[]) {
    const res = await this.generateText(`Categorize the following places into types like 'Sightseeing', 'Dining', 'Nature':\n${JSON.stringify(places)}`);
    return { success: res.success, categorized: res.text, error: res.error };
  }

  async explainTravelOptions(options: any) {
    return this.generateText(`Explain these travel options concisely:\n${JSON.stringify(options)}`);
  }

  async parseTravelRequest(requestText: string) {
    const res = await this.generateItinerary(`Parse this travel request into JSON: ${requestText}`, "Return ONLY valid JSON.");
    return { success: res.success, parsedData: res.data, error: res.error };
  }
}
