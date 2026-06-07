import mongoose from 'mongoose';

const visitSchema = new mongoose.Schema({
  storeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: [true, 'Store reference is required']
  },
  date: {
    type: String,
    required: false,
    default: ''
  },
  metWith: {
    type: String,
    enum: ['Owner', 'Manager', 'Promoter', 'Other', ''],
    default: ''
  },
  brandsAvailable: [{
    type: String
  }],
  brandsOnboarded: [{
    type: String
  }],
  warrantyBusinessStatus: {
    type: String,
    default: '',
    trim: true
  },
  opportunityIdentified: {
    type: String,
    default: '',
    trim: true
  },
  supportRequired: {
    type: String,
    default: '',
    trim: true
  },
  objectionsRaised: {
    type: String,
    default: '',
    trim: true
  },
  remarks: {
    type: String,
    default: '',
    trim: true
  },
  nextAction: {
    type: String,
    default: '',
    trim: true
  },
  followUpDate: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

const Visit = mongoose.model('Visit', visitSchema);
export default Visit;
