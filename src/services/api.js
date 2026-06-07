import axios from 'axios';

// Initialize a centralized Axios client instance pointing to backend REST base URL
const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Centralized API Action Operations
export const storeService = {
  // Fetch all registered appliance showrooms
  getStores: async () => {
    const res = await API.get('/stores');
    return res.data;
  },

  // Fetch a single showroom profile by MongoDB ObjectID
  getStoreById: async (id) => {
    const res = await API.get(`/stores/${id}`);
    return res.data;
  },

  // Create a new electronics showroom registration
  createStore: async (storeData) => {
    const res = await API.post('/stores', storeData);
    return res.data;
  },

  // Create a new showroom via Quick Add
  quickCreateStore: async (storeData) => {
    const res = await API.post('/stores/quick', storeData);
    return res.data;
  },

  // Update showroom profile configurations
  updateStore: async (id, storeData) => {
    const res = await API.put(`/stores/${id}`, storeData);
    return res.data;
  },

  // Cycle onboarding status: interested -> in-progress -> not-interested
  cycleStoreStatus: async (id) => {
    const res = await API.patch(`/stores/${id}/status`);
    return res.data;
  },

  // Cascading deletion of a showroom profile and associated visits
  deleteStore: async (id) => {
    const res = await API.delete(`/stores/${id}`);
    return res.data;
  }
};

export const visitService = {
  // Fetch all registered client relationship visit logs
  getVisits: async () => {
    const res = await API.get('/visits');
    return res.data;
  },

  // Log a new CRM showroom interaction visit
  createVisit: async (visitData) => {
    const res = await API.post('/visits', visitData);
    return res.data;
  },

  // Update an existing visit log's remarks or met person
  updateVisit: async (id, visitData) => {
    const res = await API.put(`/visits/${id}`, visitData);
    return res.data;
  }
};

export const aiService = {
  // Ask AI relational database questions
  askQuestion: async (question) => {
    const res = await API.post('/ai/ask', { question });
    return res.data;
  }
};

export const voiceNoteService = {
  // Fetch all voice notes for a specific store
  getVoiceNotesByStore: async (storeId) => {
    const res = await API.get(`/voice-notes/store/${storeId}`);
    return res.data;
  },

  // Upload a new voice note (Base64 audio payload)
  uploadVoiceNote: async (voiceNoteData) => {
    const res = await API.post('/voice-notes', voiceNoteData);
    return res.data;
  },

  // Delete a voice note
  deleteVoiceNote: async (id) => {
    const res = await API.delete(`/voice-notes/${id}`);
    return res.data;
  }
};
