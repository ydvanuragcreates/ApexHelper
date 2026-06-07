import mongoose from 'mongoose';

const brandSchema = new mongoose.Schema({
  available: {
    type: Boolean,
    default: false
  },
  onboarded: {
    type: Boolean,
    default: false
  },
  warrantyCount: {
    type: Number,
    default: 0
  },
  warrantyVolume: {
    type: Number,
    default: 0
  }
}, { _id: false });

const storeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: false,
    default: '',
    trim: true
  },
  ownerName: {
    type: String,
    default: '',
    trim: true
  },
  ownerContact: {
    type: String,
    default: '',
    trim: true
  },
  managerContact: {
    type: String,
    default: '',
    trim: true
  },
  address: {
    type: String,
    required: false,
    default: '',
    trim: true
  },
  brands: {
    lloyd: {
      type: brandSchema,
      default: () => ({ available: false, onboarded: false, warrantyCount: 0 })
    },
    hitachi: {
      type: brandSchema,
      default: () => ({ available: false, onboarded: false, warrantyCount: 0 })
    },
    haier: {
      type: brandSchema,
      default: () => ({ available: false, onboarded: false, warrantyCount: 0 })
    }
  },

  // --- NEW: RM Workflow Classification ---
  category: {
    type: String,
    enum: ['onboarded', 'alignment_required', 'need_help'],
    default: 'onboarded'
  },
  potentialLevel: {
    type: String,
    enum: ['high', 'medium', 'low', 'none'],
    default: 'none'
  },

  alignmentNeeds: [{
    type: String,
    enum: ['isd', 'hpc', 'promoter_training', 'process', 'operational']
  }],
  helpNeeded: [{
    type: String,
    enum: ['team_leader', 'service_manager', 'operations', 'management']
  }],
  
  // Confidence Store Fields
  isConfidenceStore: {
    type: Boolean,
    default: false
  },
  expectedAmcCount: {
    type: Number,
    default: 0
  },
  achievedAmcCount: {
    type: Number,
    default: 0
  },
  confidenceScore: {
    type: Number,
    min: 1,
    max: 10,
    default: 1
  },
  confidenceReason: {
    type: String,
    default: '',
    trim: true
  },
  nextFollowUpDate: {
    type: Date
  },
  confidenceStatus: {
    type: String,
    enum: ['Ready for Sales', 'Onboarding in Progress', 'Owner Aligned', 'Promoter Aligned', 'First AMC Expected', 'Active AMC Store'],
    default: 'Owner Aligned'
  },
  rmNotes: {
    type: String,
    default: '',
    trim: true
  },

  // --- LEGACY fields kept for backward compatibility ---
  status: {
    type: String,
    required: false,
    enum: ['onboarded', 'interested', 'rejected'],
    default: 'interested'
  },
  onboardedBrands: {
    lloyd: { type: Boolean, default: false },
    hitachi: { type: Boolean, default: false },
    haier: { type: Boolean, default: false }
  },
  representativeType: {
    type: String,
    enum: ['Manager', 'Promoter'],
    default: 'Manager'
  },
  potential: {
    type: String,
    default: '0'
  },
  potentialReason: {
    type: String,
    default: '',
    trim: true
  }
}, {
  timestamps: true
});

const Store = mongoose.model('Store', storeSchema);
export default Store;
