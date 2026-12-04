const { createHash } = require("node:crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const RevokedToken = require("../models/RevokedToken");
const User = require("../models/User");

const requireSignin = async (req, res, next) => {
    const token = /^Bearer\s+(\S+)$/i.exec(req.get("Authorization") || "")?.[1];
    if (!token) {
        return res.status(401).json({ error: "Authentication required" });
    }

    let claims;
    try {
        claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
        return res.status(401).json({ error: "Invalid or expired session" });
    }
    if (!mongoose.isObjectIdOrHexString(claims?.id) || !Number.isSafeInteger(claims.exp)) {
        return res.status(401).json({ error: "Invalid or expired session" });
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const [user, revoked] = await Promise.all([
        User.findById(claims.id).select("role").lean(),
        RevokedToken.exists({ _id: tokenHash })
    ]);
    if (!user || revoked) {
        return res.status(401).json({ error: "Session ended. Sign in again." });
    }

    req.auth = {
        _id: user._id.toString(),
        role: user.role,
        tokenHash,
        expiresAt: new Date(claims.exp * 1000)
    };
    next();
};

module.exports = requireSignin;
