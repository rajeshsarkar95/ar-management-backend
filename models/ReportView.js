const { Schema, models, model } = require("mongoose");

const viewSchema = new Schema(
  {
    userKey: { type: String, required:true},
    reportId: { type: String, required:true},
    viewedAt: { type: Date, default: Date.now},
  },
  { versionKey:false}
);

viewSchema.index({ userKey: 1, reportId: 1 }, { unique: true });
module.exports = models.ReportView || model("ReportView", viewSchema);
