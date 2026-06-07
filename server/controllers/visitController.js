import Visit from '../models/Visit.js';
import Store from '../models/Store.js';

// @desc    Get all visits (optionally filter by storeId)
// @route   GET /api/visits
// @access  Public
export const getVisits = async (req, res) => {
  try {
    const { storeId } = req.query;
    const filter = {};

    if (storeId) {
      filter.storeId = storeId;
    }

    const visits = await Visit.find(filter).sort({ date: -1 });
    res.status(200).json(visits);
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Failed to fetch visit records', error: error.message });
  }
};

// @desc    Create a new CRM visit log
// @route   POST /api/visits
// @access  Public
export const createVisit = async (req, res) => {
  try {
    const { 
      storeId, date, metWith, brandsAvailable, brandsOnboarded, 
      warrantyBusinessStatus, opportunityIdentified, supportRequired, 
      objectionsRaised, nextAction, followUpDate, remarks 
    } = req.body;

    // Validation
    if (!storeId || !date) {
      return res.status(400).json({ message: 'Please provide required fields: storeId, date' });
    }

    // Verify if store reference actually exists before registering a visit
    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(444).json({ message: `Cannot log visit: Associated store with ID "${storeId}" does not exist` });
    }

    const newVisit = new Visit({
      storeId,
      date,
      metWith: metWith || '',
      brandsAvailable: brandsAvailable || [],
      brandsOnboarded: brandsOnboarded || [],
      warrantyBusinessStatus: warrantyBusinessStatus || '',
      opportunityIdentified: opportunityIdentified || '',
      supportRequired: supportRequired || '',
      objectionsRaised: objectionsRaised || '',
      nextAction: nextAction || '',
      followUpDate: followUpDate || '',
      remarks: remarks || '' // for backwards compatibility
    });

    const savedVisit = await newVisit.save();
    res.status(201).json(savedVisit);
  } catch (error) {
    res.status(400).json({ message: 'Invalid visit logs provided', error: error.message });
  }
};

// @desc    Update an existing CRM visit log
// @route   PUT /api/visits/:id
// @access  Public
export const updateVisit = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const visit = await Visit.findById(id);
    if (!visit) {
      return res.status(404).json({ message: 'Visit record not found' });
    }

    const allowedFields = [
      'metWith', 'brandsAvailable', 'brandsOnboarded', 'warrantyBusinessStatus',
      'opportunityIdentified', 'supportRequired', 'objectionsRaised', 'nextAction',
      'followUpDate', 'remarks'
    ];

    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        visit[field] = updateData[field];
      }
    });

    const updatedVisit = await visit.save();
    res.status(200).json(updatedVisit);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update visit record', error: error.message });
  }
};
