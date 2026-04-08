const mongoose = require('mongoose');
const Schema   = mongoose.Schema;

const lossMitigationSchema = new Schema({
  loan:      { type: Schema.Types.ObjectId, ref: 'Loan', required: true },
  caseNumber:{ type: String, unique: true },
  caseType: {
    type: String,
    enum: ['forbearance', 'repayment_plan', 'loan_modification', 'short_sale', 'deed_in_lieu', 'partial_claim', 'other'],
    required: true
  },
  status: {
    type: String,
    enum: ['open', 'under_review', 'approved', 'denied', 'withdrawn', 'completed', 'expired'],
    default: 'open'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  assignedTo:       { type: Schema.Types.ObjectId, ref: 'User' },
  openDate:         { type: Date, default: Date.now },
  targetCloseDate:  { type: Date },
  closeDate:        { type: Date },
  notes:            { type: String },
  aiRecommendation: { type: String },
  aiRecommendationDate: { type: Date },
  trialPeriodStart: { type: Date },
  trialPeriodEnd:   { type: Date },
  modifiedPayment:  { type: Number },
  modifiedRate:     { type: Number },
  modifiedTerm:     { type: Number },
  deferredAmount:   { type: Number }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

lossMitigationSchema.pre('save', function(next) {
  if (!this.caseNumber) {
    this.caseNumber = 'LM-' + Date.now();
  }
  next();
});

const LossMitigation = mongoose.model('LossMitigation', lossMitigationSchema);

module.exports = LossMitigation;
