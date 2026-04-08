const mongoose = require('mongoose');
const Schema   = mongoose.Schema;

const paymentSchema = new Schema({
  loan:      { type: Schema.Types.ObjectId, ref: 'Loan', required: true },
  dueDate:   { type: Date, required: true },
  paidDate:  { type: Date },
  amount:    { type: Number, required: true },
  principal: { type: Number },
  interest:  { type: Number },
  escrow:    { type: Number },
  lateFee:   { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['paid', 'missed', 'partial', 'pending', 'reversed'],
    default: 'pending'
  },
  notes: { type: String }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = Payment;
