import mongoose from 'mongoose';

const voiceNoteSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: [true, 'Store reference is required']
  },
  visitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Visit',
    required: false
  },
  audioUrl: {
    type: String,
    required: [true, 'Audio file URL or path is required']
  },
  fileName: {
    type: String,
    required: true
  },
  duration: {
    type: Number, // duration in seconds
    default: 0
  },
  transcription: {
    type: String,
    default: '',
    trim: true
  },
  transcriptionStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  }
}, {
  timestamps: true
});

const VoiceNote = mongoose.model('VoiceNote', voiceNoteSchema);
export default VoiceNote;
