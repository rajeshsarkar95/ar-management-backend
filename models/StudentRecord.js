const mongoose = require('mongoose');

const studentRecordSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['document', 'disciplinary', 'transfer', 'promotion', 'leaving-certificate'],
    required: true,
    index: true,
  },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000 },
  date: { type: Date, default: Date.now },
  fileUrl: { type: String, trim: true, maxlength: 2048 },
  fileName: { type: String, trim: true, maxlength: 255 },
  fileType: { type: String, trim: true, maxlength: 100 },
  fileSize: { type: Number, min: 0 },
  filePublicId: { type: String, trim: true },
  fileFormat: { type: String, trim: true },
  status: {
    type: String,
    enum: ['active', 'pending', 'issued', 'cancelled', 'promoted', 'retained'],
    default: 'active',
  },
  decision: { type: String, enum: ['promote', 'retain'] },
  fromClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  toClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  session: { type: String, trim: true },
  issuedAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

studentRecordSchema.index({ student: 1, type: 1, date: -1 });

module.exports = mongoose.model('StudentRecord', studentRecordSchema);
