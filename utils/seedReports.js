/**
 * Adds sample reports to an EMPTY collection.
 * Run:  MONGODB_URI="mongodb://127.0.0.1:27017/yourdb" node utils/seedReports.js
 */
try { require("dotenv").config(); } catch { /* dotenv is optional */ }
const mongoose = require("mongoose");
const Report = require("../models/Report");
const ReportCounter = require("../models/ReportCounter");
const { CATEGORIES, STATUSES } = require("./reportConstants").default;

const AUTHORS = ["Aarav Sharma", "Priya Nair", "Daniel Kim", "Sofia Martinez", "Grace Okafor"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

async function seed() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error("Set MONGODB_URI or MONGO_URI first.");
  await mongoose.connect(uri);
  if (await Report.exists({})) {
    console.log("Reports already exist. Nothing added.");
    return;
  }

  const reports = Array.from({ length: 60 }, (_, i) => {
    const createdAt = daysAgo((59 - i) * 5);
    const views = 20 + Math.floor(Math.random() * 400);
    const downloads = Math.floor(views * Math.random() * 0.4);
    const category = pick(CATEGORIES);
    return {
      reportId: `RPT-${1001 + i}`,
      seq: 1001 + i,
      name: `Sample ${category.replace(" Reports", "")} Report ${i + 1}`,
      category,
      author: pick(AUTHORS),
      status: pick(STATUSES),
      description: "Sample data created by the seed script.",
      createdAt,
      updatedAt: createdAt,
      views,
      downloads,
      sizeMb: 1 + Math.floor(Math.random() * 50),
      traffic: { [createdAt.slice(0, 7)]: { views, downloads } },
    };
  });

  await Report.insertMany(reports);
  await ReportCounter.updateOne({ _id: "report" }, { $set: { seq: reports.length } }, { upsert: true });
  console.log(`Added ${reports.length} sample reports.`);
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
