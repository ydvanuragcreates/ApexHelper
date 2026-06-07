import Store from '../models/Store.js';
import Visit from '../models/Visit.js';

// @desc    Get all stores
// @route   GET /api/stores
// @access  Public
export const getStores = async (req, res) => {
  try {
    const stores = await Store.find().sort({ createdAt: -1 });
    res.status(200).json(stores);
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Failed to fetch stores', error: error.message });
  }
};

// @desc    Get store by ID
// @route   GET /api/stores/:id
// @access  Public
export const getStoreById = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store record not found' });
    }
    res.status(200).json(store);
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Failed to fetch store details', error: error.message });
  }
};

// @desc    Create a new store
// @route   POST /api/stores
// @access  Public
export const createStore = async (req, res) => {
  try {
    const { 
      name, ownerName, ownerContact, managerContact, representativeType, address, 
      status, onboardedBrands, potential, potentialReason, brands, category, 
      potentialLevel, alignmentNeeds, helpNeeded,
      isConfidenceStore, expectedAmcCount, achievedAmcCount, confidenceScore, confidenceReason, nextFollowUpDate, confidenceStatus, rmNotes 
    } = req.body;

    // Quick basic validation
    if (!name || !address) {
      return res.status(400).json({ message: 'Please provide all mandatory fields: name, address' });
    }

    const newStore = new Store({
      name,
      ownerName,
      ownerContact,
      managerContact,
      representativeType: representativeType || 'Manager',
      address,
  // New RM workflow fields
      category: category || 'onboarded',
      potentialLevel: potentialLevel || 'none',

      alignmentNeeds: alignmentNeeds || [],
      helpNeeded: helpNeeded || [],
      status: status || 'interested',
      // Confidence Fields
      isConfidenceStore: isConfidenceStore || false,
      expectedAmcCount: expectedAmcCount || 0,
      achievedAmcCount: achievedAmcCount || 0,
      confidenceScore: confidenceScore || 1,
      confidenceReason: confidenceReason || '',
      nextFollowUpDate: nextFollowUpDate || null,
      confidenceStatus: confidenceStatus || 'Owner Aligned',
      rmNotes: rmNotes || '',
      
      brands: brands || {
        lloyd: { available: false, onboarded: false, warrantyCount: 0, warrantyVolume: 0 },
        hitachi: { available: false, onboarded: false, warrantyCount: 0, warrantyVolume: 0 },
        haier: { available: false, onboarded: false, warrantyCount: 0, warrantyVolume: 0 }
      }
    });

    const savedStore = await newStore.save();
    res.status(201).json(savedStore);
  } catch (error) {
    res.status(400).json({ message: 'Invalid store data provided', error: error.message });
  }
};

// @desc    Update a store
// @route   PUT /api/stores/:id
// @access  Public
export const updateStore = async (req, res) => {
  try {
    const { 
      name, ownerName, ownerContact, managerContact, representativeType, address, 
      status, brands, category, potentialLevel, alignmentNeeds, helpNeeded,
      isConfidenceStore, expectedAmcCount, achievedAmcCount, confidenceScore, confidenceReason, nextFollowUpDate, confidenceStatus, rmNotes 
    } = req.body;

    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store record not found' });
    }

    if (name !== undefined) store.name = name;
    if (ownerName !== undefined) store.ownerName = ownerName;
    if (ownerContact !== undefined) store.ownerContact = ownerContact;
    if (managerContact !== undefined) store.managerContact = managerContact;
    if (representativeType !== undefined) store.representativeType = representativeType;
    if (address !== undefined) store.address = address;
    if (status !== undefined) store.status = status;
    if (brands !== undefined) store.brands = brands;
    // New RM workflow fields
    if (category !== undefined) store.category = category;
    if (potentialLevel !== undefined) store.potentialLevel = potentialLevel;

    if (alignmentNeeds !== undefined) store.alignmentNeeds = alignmentNeeds;
    if (helpNeeded !== undefined) store.helpNeeded = helpNeeded;

    // Confidence Store Fields
    if (isConfidenceStore !== undefined) store.isConfidenceStore = isConfidenceStore;
    if (expectedAmcCount !== undefined) store.expectedAmcCount = expectedAmcCount;
    if (achievedAmcCount !== undefined) store.achievedAmcCount = achievedAmcCount;
    if (confidenceScore !== undefined) store.confidenceScore = confidenceScore;
    if (confidenceReason !== undefined) store.confidenceReason = confidenceReason;
    if (nextFollowUpDate !== undefined) store.nextFollowUpDate = nextFollowUpDate;
    if (confidenceStatus !== undefined) store.confidenceStatus = confidenceStatus;
    if (rmNotes !== undefined) store.rmNotes = rmNotes;

    const updatedStore = await store.save();
    res.status(200).json(updatedStore);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update store data', error: error.message });
  }
};

// @desc    Toggle Store category (cycles: onboarded -> alignment_required -> need_help -> active -> onboarded)
// @route   PATCH /api/stores/:id/status
// @access  Public
export const toggleStoreStatus = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store record not found' });
    }

    // Cycle RM workflow category
    const cycle = ['onboarded', 'alignment_required', 'need_help', 'active'];
    const currentIdx = cycle.indexOf(store.category || 'onboarded');
    store.category = cycle[(currentIdx + 1) % cycle.length];

    // Also update legacy status for backward compat
    if (store.category === 'active' || store.category === 'onboarded') {
      store.status = 'onboarded';
    } else if (store.category === 'need_help') {
      store.status = 'rejected';
    } else {
      store.status = 'interested';
    }
    
    const updatedStore = await store.save();
    res.status(200).json(updatedStore);
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Failed to cycle store category', error: error.message });
  }
};

// @desc    Delete store & cascade delete all its visit records
// @route   DELETE /api/stores/:id
// @access  Public
export const deleteStore = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store record not found' });
    }

    // Delete the store
    await Store.findByIdAndDelete(req.params.id);

    // Cascade delete associated visits
    await Visit.deleteMany({ storeId: req.params.id });

    res.status(200).json({ message: `Store "${store.name}" and all associated visits have been successfully deleted` });
  } catch (error) {
    res.status(500).json({ message: 'Server Error: Failed to delete store', error: error.message });
  }
};

// @desc    Quick Add store (minimal fields) and optionally log a visit
// @route   POST /api/stores/quick
// @access  Public
export const quickCreateStore = async (req, res) => {
  try {
    const { name, ownerName, ownerContact, address, remarks } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Store name is required' });
    }

    const newStore = new Store({
      name,
      ownerName: ownerName || '',
      ownerContact: ownerContact || '',
      address: address || '',
      // New RM workflow defaults
      category: 'onboarded',
      potentialLevel: 'none',
      confidenceLevel: 'exploring',
      alignmentNeeds: [],
      helpNeeded: [],
      // Legacy fields
      status: 'interested',
      representativeType: 'Manager',
      onboardedBrands: { lloyd: false, hitachi: false, haier: false },
      potential: '0',
      potentialReason: remarks || 'Quick registered.',
      brands: {
        lloyd: { selling: false, sales: { number: 0, secondaryNumber: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Brand', details: '' } },
        godrej: { selling: false, sales: { number: 0, secondaryNumber: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Brand', details: '' } },
        hitachi: { selling: false, sales: { number: 0, secondaryNumber: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Brand', details: '' } },
        haier: { selling: false, sales: { number: 0, secondaryNumber: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Brand', details: '' } }
      }
    });

    const savedStore = await newStore.save();

    // If remarks are provided, automatically log a Visit touchpoint
    if (remarks && remarks.trim()) {
      const initialVisit = new Visit({
        storeId: savedStore._id,
        date: new Date().toISOString().split('T')[0],
        metPerson: ownerName || 'Owner/Representative',
        remarks: remarks.trim(),
        salesUpdate: {},
        warrantyUpdate: {}
      });
      await initialVisit.save();
    }

    res.status(201).json(savedStore);
  } catch (error) {
    res.status(400).json({ message: 'Failed to quick create store', error: error.message });
  }
};
