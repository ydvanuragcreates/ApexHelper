import express from 'express';
import { 
  uploadVoiceNote, 
  getVoiceNotesByStore, 
  deleteVoiceNote 
} from '../controllers/voiceNoteController.js';

const router = express.Router();

// Upload a new voice note
router.post('/', uploadVoiceNote);

// Get all voice notes for a specific store
router.get('/store/:storeId', getVoiceNotesByStore);

// Delete a specific voice note
router.delete('/:id', deleteVoiceNote);

export default router;
