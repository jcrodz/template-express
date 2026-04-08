const mongoose = require('mongoose');
const Schema   = mongoose.Schema;

const loanSchema = new Schema({
  loanNumber:      { type: String, required: true, unique: true },
  borrower:        { type: Schema.Types.ObjectId, ref: 'Borrower' },
  loanType: {
    type: String,
    enum: ['conventional', 'FHA', 'VA', 'USDA', 'jumbo', 'commercial'],
    default: 'conventional'
  },
  originalBalance:  { type: Number, required: true },
  currentBalance:   { type: Number, required: true },
  interestRate:     { type: Number, required: true },
  monthlyPayment:   { type: Number },
  originationDate:  { type: Date },
  maturityDate:     { type: Date },
  nextPaymentDue:   { type: Date },
  lastPaymentDate:  { type: Date },
  lastPaymentAmount:{ type: Number },
  daysDelinquent:   { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['current', 'delinquent_30', 'delinquent_60', 'delinquent_90', 'default', 'foreclosure', 'REO', 'paid_off', 'active_modification'],
    default: 'current'
  },
  propertyAddress:  { type: String },
  propertyCity:     { type: String },
  propertyState:    { type: String },
  propertyZip:      { type: String },
  propertyType: {
    type: String,
    enum: ['single_family', 'condo', 'townhome', 'multi_family', 'commercial', 'land'],
    default: 'single_family'
  },
  propertyValue:    { type: Number },
  servicingNotes:   { type: String },
  aiAnalysis:       { type: String },
  aiRecommendation: { type: String },
  aiAnalysisDate:   { type: Date },
  assignedTo:       { type: Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

loanSchema.virtual('ltv').get(function() {
  if (this.propertyValue && this.propertyValue > 0) {
    return ((this.currentBalance / this.propertyValue) * 100).toFixed(1);
  }
  return null;
});

loanSchema.virtual('equity').get(function() {
  if (this.propertyValue) {
    return this.propertyValue - this.currentBalance;
  }
  return null;
});

const Loan = mongoose.model('Loan', loanSchema);

module.exports = Loan;
