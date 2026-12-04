const mongoose = require("mongoose");

const revokedTokenSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    expiresAt: { type: Date, required: true }
});
revokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RevokedToken", revokedTokenSchema);
