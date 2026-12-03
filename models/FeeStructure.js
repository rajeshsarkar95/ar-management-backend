const mongoose = require('mongoose');

const feeStructureSchema = new mongoose.Schema({
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  session: { type: String, required: true, trim: true },
  feeType: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
  amount: { type: Number, required: true, min: 0.01 },
  frequency: { type: String, enum: ['monthly', 'annual', 'one-time'], default: 'monthly' },
  dueDay: { type: Number, min: 1, max: 28, default: 10 },
  description: { type: String, trim: true, maxlength: 300, default: '' },
}, { timestamps: true });

feeStructureSchema.index({ class: 1, session: 1, feeType: 1 }, { unique: true });

module.exports = mongoose.model('FeeStructure', feeStructureSchema);
