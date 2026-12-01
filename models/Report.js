const mongoose = require("mongoose");
const { CATEGORIES, STATUSES } = require("../utils/reportConstants");

const reportSchema = new mongoose.Schema(
  {
    reportId: { type: String, required: true, unique: true, index: true },
    seq: { type: Number, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, enum: CATEGORIES },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, required: true, enum: STATUSES },
    description: { type: String, default: "", maxlength: 500 },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    views: { type: Number, default: 0, min: 0 },
    downloads: { type: Number, default: 0, min: 0 },
    sizeMb: { type: Number, default: 0, min: 0 },
    traffic: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
  },
  { versionKey: false}
  
);


module.exports = mongoose.models.Report || mongoose.model("Report", reportSchema);
