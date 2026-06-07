import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import storeRoutes from './routes/storeRoutes.js';
import visitRoutes from './routes/visitRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import voiceNoteRoutes from './routes/voiceNoteRoutes.js';

// Load environmental variables
dotenv.config({ override: true });

// Initiate database connection
connectDB();

const app = express();

// Standard middleware
app.use(cors());
app.use(express.json());

// Main entrypoint welcome message
app.get('/', (req, res) => {
  res.status(200).json({
    status: "online",
    message: "Welcome to the KhuchCRM REST API Service!",
    version: "1.0.0",
    documentation: {
      stores: "/api/stores",
      visits: "/api/visits",
      ai: "/api/ai"
    }
  });
});

// Bind Route structures
app.use('/api/stores', storeRoutes);
app.use('/api/visits', visitRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/voice-notes', voiceNoteRoutes);
app.use('/uploads', express.static('uploads'));

// Catch-all 404 Route handler
app.use((req, res) => {
  res.status(404).json({ message: `API Endpoint Not Found: ${req.originalUrl}` });
});

// Load listener configuration
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\x1b[35m%s\x1b[0m`, `🚀 CRM Backend Server running on port ${PORT}`);
  console.log(`\x1b[32m%s\x1b[0m`, `   ➜ Local API endpoints accessible at http://localhost:${PORT}`);
});
