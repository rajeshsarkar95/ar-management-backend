const { Schema, models, model } = require("mongoose");
const { ACTIVITY_TYPES } = require("../utils/reportConstants");

const activitySchema = new Schema(
  {
    type: { type: String, required: true,enum: ACTIVITY_TYPES },
    user: { type: String, required: true},
    reportName: { type: String, required:true},
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

module.exports = models.ReportActivity || model("ReportActivity", activitySchema);
