import express from 'express';
import { askQuestion } from '../controllers/aiController.js';

const router = express.Router();

// Route: POST /api/ai/ask
router.post('/ask', askQuestion);

export default router;
