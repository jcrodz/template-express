const mongoose = require('mongoose');
const Schema   = mongoose.Schema;

const communicationSchema = new Schema({
  loan:    { type: Schema.Types.ObjectId, ref: 'Loan', required: true },
  user:    { type: Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    enum: ['note', 'call', 'letter', 'email', 'ai_generated', 'sms'],
    default: 'note'
  },
  subject:          { type: String },
  content:          { type: String, required: true },
  contactAttempt:   { type: Boolean, default: false },
  responseReceived: { type: Boolean, default: false },
  direction: {
    type: String,
    enum: ['outbound', 'inbound', 'internal'],
    default: 'internal'
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const Communication = mongoose.model('Communication', communicationSchema);

module.exports = Communication;
