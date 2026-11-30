const Report = require("../models/Report");
const ReportActivity = require("../models/ReportActivity");
const ReportView = require("../models/ReportView");
const ReportCounter = require("../models/ReportCounter");
const { today } = require("../utils/reportConstants");
const { ApiError } = require("../utils/reportHttp");
const { toReport, toActivity } = require("../utils/reportFormat");
const { buildQuery, positiveInt, text } = require("../utils/reportQuery");
const { toCsv } = require("../utils/reportCsv");

const STORAGE_QUOTA_GB = Number(process.env.REPORTHUB_STORAGE_GB) || 10;
const notFound = () => new ApiError(404, "Report not found.");

async function log(type, reportName, user) {
  return toActivity(await ReportActivity.create({ type, reportName, user: user.name }));
}

const recentActivities = async (limit) =>
  (await ReportActivity.find().sort({ createdAt: -1 }).limit(limit).lean()).map(toActivity);

async function getDashboard(req, res) {
  const [reports, activities, views] = await Promise.all([
    Report.find().lean(),
    recentActivities(20),
    ReportView.find({ userKey: req.reportUser.key }).sort({ viewedAt: -1 }).limit(5).lean(),
  ]);
  res.json({
    reports: reports.map(toReport),
    activities,
    recentlyViewedIds: views.map((v) => v.reportId),
    referenceDate: today(),
    currentUser: req.reportUser.name,
    storageQuotaGb: STORAGE_QUOTA_GB,
  });
}

async function listReports(req, res) {
  const page = positiveInt(req.query, "page", 1, 100000);
  const pageSize = positiveInt(req.query, "pageSize", 10, 100);
  const { filter, sort } = buildQuery(req.query);
  const [docs, total] = await Promise.all([
    Report.find(filter).sort(sort).skip((page - 1) * pageSize).limit(pageSize).lean(),
    Report.countDocuments(filter),
  ]);
  res.json({
    data: docs.map(toReport),
    pagination: { page, pageSize, total, pageCount: Math.max(1, Math.ceil(total / pageSize)) },
  });
}

async function getReport(req, res) {
  const doc = await Report.findOne({ reportId: req.params.id }).lean();
  if (!doc) throw notFound();
  res.json({ report: toReport(doc) });
}

async function createReport(req, res) {
  const counter = await ReportCounter.findOneAndUpdate(
    { _id: "report" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after", new: true }
  );
  const doc = await Report.create({
    ...req.draft,
    reportId: `RPT-${1000 + counter.seq}`,
    seq: 1000 + counter.seq,
    createdAt: today(),
    updatedAt: today(),
  });
  const activity = await log("created", doc.name, req.reportUser);
  res.status(201).json({ report: toReport(doc), activity });
}

async function updateReport(req, res) {
  const doc = await Report.findOne({ reportId: req.params.id });
  if (!doc) throw notFound();
  const previous = doc.status;
  doc.set({ ...req.draft, updatedAt: today() });
  await doc.save();

  const type = doc.status === "Published" && previous !== "Published"
    ? previous === "Pending Review" ? "approved" : "published"
    : "updated";
  const activity = await log(type, doc.name, req.reportUser);
  res.json({ report: toReport(doc), activity });
}

async function remove(ids, user) {
  const docs = await Report.find({ reportId: { $in: ids } }, "reportId name").lean();
  if (!docs.length) return { deletedIds: [], activity: null };
  const deletedIds = docs.map((d) => d.reportId);
  await Promise.all([
    Report.deleteMany({ reportId: { $in: deletedIds } }),
    ReportView.deleteMany({ reportId: { $in: deletedIds } }),
  ]);
  const label = docs.length === 1 ? docs[0].name : `${docs.length} reports`;
  return { deletedIds, activity: await log("deleted", label, user) };
}

async function deleteReport(req, res) {
  const result = await remove([req.params.id], req.reportUser);
  if (!result.deletedIds.length) throw notFound();
  res.json(result);
}

async function deleteReports(req, res) {
  res.json(await remove(req.body.ids, req.reportUser));
}

async function increment(reportId, field) {
  const month = today().slice(0, 7);
  const doc = await Report.findOneAndUpdate(
    { reportId },
    { $inc: { [field]: 1, [`traffic.${month}.${field}`]: 1 } },
    { returnDocument: "after", new: true }
  ).lean();
  if (!doc) throw notFound();
  return doc;
}

async function viewReport(req, res) {
  const doc = await increment(req.params.id, "views");
  await ReportView.updateOne(
    { userKey: req.reportUser.key, reportId: doc.reportId },
    { $set: { viewedAt: new Date() } },
    { upsert: true }
  );
  res.json({ report: toReport(doc) });
}

async function downloadReport(req, res) {
  const doc = await increment(req.params.id, "downloads");
  const activity = await log("downloaded", doc.name, req.reportUser);
  res.json({ report: toReport(doc), activity });
}

async function exportReports(req, res) {
  const { filter, sort } = buildQuery(req.query);
  const ids = text(req.query, "ids");
  if (ids) filter.reportId = { $in: ids.split(",") };
  const docs = await Report.find(filter).sort(sort).lean();
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Content-Disposition", `attachment; filename="reporthub-${today()}.csv"`);
  res.send(toCsv(docs.map(toReport)));
}

async function listActivities(req, res) {
  res.json({ data: await recentActivities(positiveInt(req.query, "limit", 20, 200)) });
}

module.exports = {
  getDashboard,
  listActivities,
  listReports,
  createReport,
  deleteReports,
  exportReports,
  getReport,
  updateReport,
  deleteReport,
  viewReport,
  downloadReport,
};
