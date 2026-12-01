const express = require("express");
const ctrl = require("../controllers/reportController");
const reportAuth = require("../middleware/reportAuth");
const { protect } = require("../middleware/auth"); // CHECK: copy from studentRoutes.js
const { validateDraft, validateIds } = require("../middleware/reportValidation");
const { asyncHandler: h, errorHandler } = require("../utils/reportHttp");

const router = express.Router();
const json = express.json({ limit: "100kb" });

const noStore = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};

// protect sets req.user, then reportAuth sets req.reportUser
const guard = [noStore, protect, reportAuth];

// Dashboard and activity
router.get("/dashboard", guard, h(ctrl.getDashboard));
router.get("/activities", guard, h(ctrl.listActivities));

// Report collection
router.get("/reports", guard, h(ctrl.listReports));
router.post("/reports", guard, json, validateDraft({ partial: false }), h(ctrl.createReport));
router.delete("/reports", guard, json, validateIds, h(ctrl.deleteReports));

// Must stay above /reports/:id
router.get("/reports/export", guard, h(ctrl.exportReports));

// Single report
router.get("/reports/:id", guard, h(ctrl.getReport));
router.patch("/reports/:id", guard, json, validateDraft({ partial: true }), h(ctrl.updateReport));
router.delete("/reports/:id", guard, h(ctrl.deleteReport));
router.post("/reports/:id/view", guard, h(ctrl.viewReport));
router.post("/reports/:id/download", guard, h(ctrl.downloadReport));

router.use(errorHandler);

module.exports = router;