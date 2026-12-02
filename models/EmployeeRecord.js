const mongoose = require('mongoose');

const employeeRecordSchema = new mongoose.Schema({
  employeeType: { type: String, enum: ['teacher', 'staff'], required: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, required: true },
  recordType: {
    type: String,
    enum: ['attendance', 'leave', 'salary', 'payroll', 'evaluation'],
    required: true,
  },
  date: { type: Date, default: Date.now },
  startDate: Date,
  endDate: Date,
  month: { type: String, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
  title: { type: String, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000 },
  status: {
    type: String,
    enum: ['active', 'present', 'absent', 'late', 'pending', 'approved', 'rejected', 'paid', 'processed'],
    default: 'active',
  },
  amount: { type: Number, min: 0 },
  allowances: { type: Number, min: 0, default: 0 },
  deductions: { type: Number, min: 0, default: 0 },
  netAmount: { type: Number, min: 0 },
  rating: { type: Number, min: 1, max: 5 },
  paidAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

employeeRecordSchema.index(
  { employeeType: 1, employeeId: 1, recordType: 1, date: 1 },
  { unique: true, partialFilterExpression: { recordType: 'attendance' } },
);
employeeRecordSchema.index(
  { employeeType: 1, employeeId: 1, recordType: 1 },
  { unique: true, partialFilterExpression: { recordType: 'salary' } },
);
employeeRecordSchema.index(
  { employeeType: 1, employeeId: 1, recordType: 1, month: 1 },
  { unique: true, partialFilterExpression: { recordType: 'payroll' } },
);

module.exports = mongoose.model('EmployeeRecord', employeeRecordSchema);
