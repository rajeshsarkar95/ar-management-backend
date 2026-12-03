const mongoose = require('mongoose');

const financeTransactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['income', 'expense'], required: true },
  description: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  method: { type: String, enum: ['cash', 'online', 'cheque', 'dd', 'bank-transfer'], default: 'cash' },
  reference: { type: String, trim: true, maxlength: 100, default: '' },
  notes: { type: String, trim: true, maxlength: 500, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

financeTransactionSchema.index({ type: 1, date: -1 });

module.exports = mongoose.model('FinanceTransaction', financeTransactionSchema);
