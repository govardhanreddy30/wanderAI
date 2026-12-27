# Local AI Travel Planner Application

A complete, production-style travel planning application powered entirely by a local **Ollama** intelligence layer. No external cloud AI API keys (OpenAI, Gemini, Claude, Groq) are used or required.

## Requirements
- Node.js (v18+)
- Ollama
- A compatible local Llama model (e.g., `llama3.2:3b`)

## Ollama Setup
1. Download and install Ollama from [ollama.com](https://ollama.com).
2. Pull your desired local model:
   ```bash
   ollama pull llama3.2:3b
   ```
3. Start the Ollama local service.

## Configuration (.env)
Configure the local AI engine parameters through the configuration block inside `.env`:
```text
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=llama3.2:3b
```

## Features Supported
- **Local AI Generation & Chatbot**: Interactive itinerary requests and multi-turn modifications handled completely by the local engine.
- **Graceful Status Matrix**: Real-time validation checks for Ollama availability, delivering responsive fallback experiences without runtime crashes.
- **Budget Optimizations & Expense Tracker**: Structured budget breakdowns and active expense entries.
