const express = require("express");
const ctrl = require("../controllers/reportController");
const reportAuth = require("../middleware/reportAuth");
const { validateDraft, validateIds } = require("../middleware/reportValidation");
const { asyncHandler, errorHandler } = require("../utils/reportHttp");

const router = express.Router();
const json = express.json({ limit: "100kb" });
const h = asyncHandler;

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/dashboard", reportAuth, h(ctrl.getDashboard));
router.get("/activities", reportAuth, h(ctrl.listActivities));
router.get("/reports", reportAuth, h(ctrl.listReports));
router.post("/reports", reportAuth, json, validateDraft({ partial: false }), h(ctrl.createReport));
router.delete("/reports", reportAuth, json, validateIds, h(ctrl.deleteReports));
router.get("/reports/export", reportAuth, h(ctrl.exportReports));
router.get("/reports/:id", reportAuth, h(ctrl.getReport));
router.patch("/reports/:id", reportAuth, json, validateDraft({ partial: true }), h(ctrl.updateReport));
router.delete("/reports/:id", reportAuth, h(ctrl.deleteReport));
router.post("/reports/:id/view", reportAuth, h(ctrl.viewReport));
router.post("/reports/:id/download", reportAuth, h(ctrl.downloadReport));
router.use(errorHandler);

module.exports = router;
