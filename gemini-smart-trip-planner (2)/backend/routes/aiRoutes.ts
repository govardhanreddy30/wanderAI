import { Router } from 'express';
import * as aiController from '../controllers/aiController';

const router = Router();

router.get('/status', aiController.checkStatus);
router.post('/generate', aiController.generateItinerary);
router.post('/chat', aiController.chatWithAI);
router.post('/change', aiController.changeTrip);

export default router;
