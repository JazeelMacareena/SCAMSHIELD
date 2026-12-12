const express = require("express");
const router = express.Router();

const requireSignin = require("../middleware/requireSignin");
const optionalSignin = require("../middleware/optionalSignin");

const {
    createReport,
    getReports,
    getReportById,
    updateReport,
    deleteReport
} = require("../controllers/reportController");

// Create report
router.post("/", requireSignin, createReport);

// Get all reports (guests and users see verified reports only)
router.get("/", optionalSignin, getReports);

// Get one report (pending/rejected only for the owner, moderators and admins)
router.get("/:reportId", optionalSignin, getReportById);

// Update report
router.put("/:reportId", requireSignin, updateReport);

// Delete report
router.delete("/:reportId", requireSignin, deleteReport);

module.exports = router;
