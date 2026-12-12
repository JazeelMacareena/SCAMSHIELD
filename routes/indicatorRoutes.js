
const express = require("express");
const router = express.Router();

const {
    createIndicator,
    getIndicators,
    getIndicatorById,
    updateIndicator,
    deleteIndicator
} = require("../controllers/indicatorController");

const requireSignin = require("../middleware/requireSignin");
const requireRole = require("../middleware/requireRole");

// Only admins and moderators can read the detection database
router.get("/", requireSignin, requireRole("admin", "moderator"), getIndicators);
router.get("/:id", requireSignin, requireRole("admin", "moderator"), getIndicatorById);

// Only admins can write
router.post("/", requireSignin, requireRole("admin"), createIndicator);
router.put("/:id", requireSignin, requireRole("admin"), updateIndicator);
router.delete("/:id", requireSignin, requireRole("admin"), deleteIndicator);

module.exports = router;
