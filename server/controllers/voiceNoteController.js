import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import VoiceNote from '../models/VoiceNote.js';

// Resolve __dirname since we are using ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * @desc    Upload new Voice Note (Base64 audio write)
 * @route   POST /api/voice-notes
 * @access  Public
 */
export const uploadVoiceNote = async (req, res) => {
  try {
    const { storeId, visitId, duration, audioData, transcription } = req.body;

    if (!storeId) {
      return res.status(400).json({ message: 'Store ID reference is required.' });
    }

    if (!audioData) {
      return res.status(400).json({ message: 'Audio data is required.' });
    }

    // Extract Base64 raw buffer
    const base64Data = audioData.split(';base64,').pop();
    const buffer = Buffer.from(base64Data, 'base64');

    // Setup Target Uploads Directory
    const uploadsDir = path.join(__dirname, '..', 'uploads', 'voice-notes');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique webm filename
    const fileName = `voice-note-${Date.now()}-${Math.round(Math.random() * 1000)}.webm`;
    const filePath = path.join(uploadsDir, fileName);

    // Save physical audio file to disk
    fs.writeFileSync(filePath, buffer);

    const audioUrl = `/uploads/voice-notes/${fileName}`;

    // Create database entry
    const voiceNote = new VoiceNote({
      storeId,
      visitId: visitId || null,
      audioUrl,
      fileName,
      duration: duration || 0,
      transcription: transcription || '',
      transcriptionStatus: transcription ? 'completed' : 'pending'
    });

    await voiceNote.save();

    res.status(201).json({
      success: true,
      message: 'Voice note uploaded successfully.',
      voiceNote
    });
  } catch (error) {
    console.error('Error uploading voice note:', error);
    res.status(500).json({ message: 'Internal Server Error uploading voice note.', error: error.message });
  }
};

/**
 * @desc    Get all Voice Notes for a specific showroom
 * @route   GET /api/voice-notes/store/:storeId
 * @access  Public
 */
export const getVoiceNotesByStore = async (req, res) => {
  try {
    const { storeId } = req.params;

    if (!storeId) {
      return res.status(400).json({ message: 'Store ID param is required.' });
    }

    const voiceNotes = await VoiceNote.find({ storeId })
      .sort({ createdAt: -1 });

    res.status(200).json(voiceNotes);
  } catch (error) {
    console.error('Error fetching voice notes:', error);
    res.status(500).json({ message: 'Internal Server Error fetching voice notes.', error: error.message });
  }
};

/**
 * @desc    Delete a specific Voice Note
 * @route   DELETE /api/voice-notes/:id
 * @access  Public
 */
export const deleteVoiceNote = async (req, res) => {
  try {
    const { id } = req.params;

    const voiceNote = await VoiceNote.findById(id);

    if (!voiceNote) {
      return res.status(404).json({ message: 'Voice note not found.' });
    }

    // Try to delete physical audio file from disk
    const filePath = path.join(__dirname, '..', 'uploads', 'voice-notes', voiceNote.fileName);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.warn(`Warning deleting physical audio file from disk: ${filePath}`, err.message);
      }
    }

    // Remove DB document
    await VoiceNote.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Voice note deleted successfully.'
    });
  } catch (error) {
    console.error('Error deleting voice note:', error);
    res.status(500).json({ message: 'Internal Server Error deleting voice note.', error: error.message });
  }
};
