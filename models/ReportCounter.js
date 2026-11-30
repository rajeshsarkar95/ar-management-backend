const { Schema, models, model } = require("mongoose");

const counterSchema = new Schema(
  { _id: String, seq: { type: Number, default: 0 } },
  { versionKey: false }
);

module.exports = models.ReportCounter || model("ReportCounter", counterSchema);
