const Report = require("../models/Report");

// Create a report
const createReport = async (req, res) => {
    try {
        const { title, scamType, description, evidence } = req.body;

        if (!title || !scamType || !description) {
            return res.status(400).json({
                error: "Title, scam type, and description are required"
            });
        }

        const report = await Report.create({
            title,
            scamType,
            description,
            evidence,
            reportedBy: req.auth._id
        });

        res.status(201).json(report);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Admins and moderators can see every report status
const isStaff = (auth) => ["admin", "moderator"].includes(auth?.role);

// Get all reports with search, filtering, and pagination
// - Guests and users: verified reports only
// - ?mine=true (signed in): your own reports, any status
// - Admins and moderators: all reports, can filter by status
const getReports = async (req, res) => {
    try {
        const { q, type, status, mine } = req.query;

        const page = parseInt(req.query.page, 10) || 1;
        const limit = 10;

        if (page < 1 || !Number.isInteger(page)) {
            return res.status(400).json({
                error: "Page must be at least 1"
            });
        }

        const skip = (page - 1) * limit;

        const filter = {};

        if (type) filter.scamType = type;

        if (mine === "true") {
            if (!req.auth) {
                return res.status(401).json({ error: "Sign in to see your reports" });
            }
            filter.reportedBy = req.auth._id;
            if (status) filter.status = status;
        } else if (isStaff(req.auth)) {
            if (status) filter.status = status;
        } else {
            filter.status = "verified";
        }

        if (q) {
            filter.$or = [
                { title: { $regex: q, $options: "i" } },
                { description: { $regex: q, $options: "i" } }
            ];
        }

        const total = await Report.countDocuments(filter);

        const reports = await Report.find(filter)
            .populate("reportedBy", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.json({
            reports,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get a single report
const getReportById = async (req, res) => {
    try {
        const report = await Report.findById(req.params.reportId)
            .populate("reportedBy", "name");

        if (!report) {
            return res.status(404).json({
                error: "Report not found"
            });
        }

        // Pending and rejected reports are only for the owner and staff
        const ownerId = report.reportedBy?._id?.toString();
        const canSee =
            report.status === "verified" ||
            isStaff(req.auth) ||
            (req.auth && ownerId === req.auth._id);

        if (!canSee) {
            return res.status(404).json({
                error: "Report not found"
            });
        }

        res.json(report);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Update a report
const updateReport = async (req, res) => {
    try {
        const report = await Report.findById(req.params.reportId);

        if (!report) {
            return res.status(404).json({
                error: "Report not found"
            });
        }

        if (
            report.reportedBy.toString() !== req.auth._id &&
            req.auth.role !== "admin"
        ) {
            return res.status(403).json({
                error: "Access denied"
            });
        }

        const { title, scamType, description, evidence } = req.body;

        if (title !== undefined) report.title = title;
        if (scamType !== undefined) report.scamType = scamType;
        if (description !== undefined) report.description = description;
        if (evidence !== undefined) report.evidence = evidence;

        await report.save();

        res.json(report);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Delete a report
const deleteReport = async (req, res) => {
    try {
        const report = await Report.findById(req.params.reportId);

        if (!report) {
            return res.status(404).json({
                error: "Report not found"
            });
        }

        if (
            report.reportedBy.toString() !== req.auth._id &&
            req.auth.role !== "admin"
        ) {
            return res.status(403).json({
                error: "Access denied"
            });
        }

        await report.deleteOne();

        res.json({
            message: "Report deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Export all controller functions
module.exports = {
    createReport,
    getReports,
    getReportById,
    updateReport,
    deleteReport
};