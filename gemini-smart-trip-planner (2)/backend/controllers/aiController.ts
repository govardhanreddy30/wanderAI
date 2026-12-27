import { Request, Response } from 'express';
import { ItineraryService } from '../services/itineraryService';
import { OllamaService } from '../services/ollamaService';

const itineraryService = new ItineraryService();
const ollamaService = new OllamaService();

export const generateItinerary = async (req: Request, res: Response) => {
    try {
        const itinerary = await itineraryService.generate(req.body);
        res.json({ success: true, itinerary });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
};

export const chatWithAI = async (req: Request, res: Response) => {
    const { message, context } = req.body;
    try {
        const reply = await ollamaService.chat(message, context);
        res.json({ success: true, reply });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
};

export const checkStatus = async (req: Request, res: Response) => {
    const status = await ollamaService.checkStatus();
    res.json({
        ollamaRunning: status.running,
        model: process.env.OLLAMA_MODEL || "llama3.2:3b"
    });
};

export const changeTrip = async (req: Request, res: Response) => {
    const { currentItinerary, changeRequest } = req.body;
    try {
        const updatedItinerary = await itineraryService.changeTrip(currentItinerary, changeRequest);
        res.json({ success: true, itinerary: updatedItinerary });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
};
