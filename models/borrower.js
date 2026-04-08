const mongoose = require('mongoose');
const Schema   = mongoose.Schema;

const borrowerSchema = new Schema({
  name:             { type: String, required: true },
  email:            { type: String },
  phone:            { type: String },
  address:          { type: String },
  city:             { type: String },
  state:            { type: String },
  zip:              { type: String },
  creditScore:      { type: Number },
  income:           { type: Number },
  employmentStatus: {
    type: String,
    enum: ['employed', 'self_employed', 'unemployed', 'retired', 'disabled'],
    default: 'employed'
  },
  hardshipReason: {
    type: String,
    enum: ['job_loss', 'medical', 'divorce', 'death_of_spouse', 'reduced_income', 'natural_disaster', 'other', 'none'],
    default: 'none'
  },
  hardshipDetails: { type: String }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const Borrower = mongoose.model('Borrower', borrowerSchema);

module.exports = Borrower;
