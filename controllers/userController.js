const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const RevokedToken = require("../models/RevokedToken");
const User = require("../models/User");

const managedRoles = ["user", "moderator"];

function publicUser(user) {
    return { id: user._id, name: user.name, email: user.email, role: user.role };
}

function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
}

function validEmail(email) {
    return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPasswordInput(password) {
    return typeof password === "string" && password.length > 0 && password.length <= 1024;
}

async function registerUser(req, res) {
    const { name, email, password } = req.body ?? {};
    const cleanName = cleanText(name);
    const cleanEmail = cleanText(email).toLowerCase();
    if (!cleanName || cleanName.length > 100 || !validEmail(cleanEmail)) {
        return res.status(400).json({ error: "Enter a name and a valid email address." });
    }
    if (!validPasswordInput(password) || [...password].length < 8 || bcrypt.truncates(password)) {
        return res.status(400).json({ error: "Use at least 8 characters and at most 72 bytes for the password." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    try {
        const user = await User.create({ name: cleanName, email: cleanEmail, password: hashedPassword });
        return res.status(201).json({ message: "User registered successfully", user: publicUser(user) });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ error: "Email already registered" });
        }
        throw error;
    }
}

async function signIn(req, res) {
    const { email, password } = req.body ?? {};
    const cleanEmail = cleanText(email).toLowerCase();
    if (!cleanEmail || cleanEmail.length > 254 || !validPasswordInput(password)) {
        return res.status(401).json({ error: "Invalid email or password" });
    }
    const user = await User.findOne({ email: cleanEmail }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
        algorithm: "HS256",
        expiresIn: "1h",
        jwtid: randomUUID()
    });
    return res.json({ message: "Login successful", token, user: publicUser(user) });
}

async function signOut(req, res) {
    await RevokedToken.updateOne(
        { _id: req.auth.tokenHash },
        { $setOnInsert: { expiresAt: req.auth.expiresAt } },
        { upsert: true }
    );
    return res.json({ message: "Sign out successful" });
}

async function getAllUsers(req, res) {
    const users = await User.find().select("-password").sort({ name: 1, _id: 1 });
    return res.json(users);
}

async function getMyProfile(req, res) {
    const user = await User.findById(req.auth._id);
    if (!user) return res.status(401).json({ error: "Session ended. Sign in again." });
    return res.json({ user: publicUser(user) });
}

async function updateMyProfile(req, res) {
    const { name, email, currentPassword } = req.body ?? {};
    const changes = {};
    if (name !== undefined) {
        changes.name = cleanText(name);
        if (!changes.name || changes.name.length > 100) {
            return res.status(400).json({ error: "Enter a name of 1 to 100 characters." });
        }
    }
    if (email !== undefined) {
        changes.email = cleanText(email).toLowerCase();
        if (!validEmail(changes.email)) {
            return res.status(400).json({ error: "Enter a valid email address." });
        }
    }
    if (name === undefined && email === undefined) {
        return res.status(400).json({ error: "Enter a name or email to update." });
    }

    const user = await User.findById(req.auth._id).select("+password");
    if (!user) return res.status(401).json({ error: "Session ended. Sign in again." });

    if (email !== undefined) {
        if (changes.email === user.email) {
            delete changes.email;
        } else if (!validPasswordInput(currentPassword) || !(await bcrypt.compare(currentPassword, user.password))) {
            return res.status(400).json({ error: "Enter your current password to change your email." });
        }
    }

    if (!Object.keys(changes).length) return res.json({ user: publicUser(user) });
    try {
        const updated = await User.findByIdAndUpdate(user._id, { $set: changes }, { returnDocument: "after", runValidators: true });
        if (!updated) return res.status(401).json({ error: "Session ended. Sign in again." });
        return res.json({ user: publicUser(updated) });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ error: "Email already registered" });
        }
        throw error;
    }
}

async function deleteMyAccount(req, res) {
    const { currentPassword } = req.body ?? {};
    const user = await User.findById(req.auth._id).select("+password");
    if (!user) return res.status(204).end();
    if (!managedRoles.includes(user.role)) {
        return res.status(403).json({ error: "Administrator accounts are managed outside the app." });
    }
    if (!validPasswordInput(currentPassword) || !(await bcrypt.compare(currentPassword, user.password))) {
        return res.status(400).json({ error: "Enter your current password to delete your account." });
    }

    const result = await User.deleteOne({ _id: user._id, role: { $in: managedRoles }, password: user.password });
    if (result.deletedCount === 0 && await User.exists({ _id: user._id })) {
        return res.status(409).json({ error: "Your account changed. Reload and try again." });
    }
    return res.status(204).end();
}

async function updateUserRole(req, res) {
    const { id } = req.params;
    const { role } = req.body ?? {};
    if (!mongoose.isObjectIdOrHexString(id) || !managedRoles.includes(role)) {
        return res.status(400).json({ error: "Select a valid user and role." });
    }
    const user = await User.findOneAndUpdate(
        { _id: id, role: { $in: managedRoles } },
        { $set: { role } },
        { returnDocument: "after", runValidators: true }
    );
    if (!user) return res.status(404).json({ error: "Manageable account not found." });
    return res.json({ user: publicUser(user) });
}

async function deleteUser(req, res) {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({ error: "Select a valid user." });
    }
    const result = await User.deleteOne({ _id: id, role: { $in: managedRoles } });
    if (!result.deletedCount) return res.status(404).json({ error: "Manageable account not found." });
    return res.status(204).end();
}

module.exports = {
    registerUser, signIn, signOut, getAllUsers, getMyProfile, updateMyProfile, deleteMyAccount, updateUserRole, deleteUser
};
