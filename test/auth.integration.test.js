const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { test, before, after } = require("node:test");
const mongoose = require("mongoose");
const User = require("../models/User");
const RevokedToken = require("../models/RevokedToken");
const app = require("../server");

const uri = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017";
if (!/^mongodb:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/?$/.test(uri)) {
    throw new Error("TEST_MONGODB_URI must be a loopback MongoDB URI with no database name.");
}

let server;
let origin;
const password = "Browser-tests-2026!";
const admin = "admin@example.test";
const member = "member@example.test";
let memberId;
let memberToken;
let adminToken;

async function request(path, { method = "GET", token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = "Bearer " + token;
    if (body) headers["Content-Type"] = "application/json";
    const response = await fetch(origin + path, {
        method, headers, body: body && JSON.stringify(body)
    });
    const payload = response.status === 204 ? undefined : await response.json();
    return { status: response.status, payload };
}

async function register(email, extras = {}) {
    return request("/auth/users", {
        method: "POST", body: { name: "Test User", email, password, ...extras }
    });
}

async function login(email, suppliedPassword = password) {
    return request("/auth/signin", { method: "POST", body: { email, password: suppliedPassword } });
}

before(async () => {
    process.env.JWT_SECRET = randomBytes(48).toString("hex");
    await mongoose.connect(uri, {
        dbName: "scamshield_auth_test_" + randomUUID().replaceAll("-", ""),
        serverSelectionTimeoutMS: 6000
    });
    await Promise.all([User.init(), RevokedToken.init()]);
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    origin = "http://127.0.0.1:" + server.address().port;

    const registeredAdmin = await register(admin);
    assert.equal(registeredAdmin.status, 201);
    await User.updateOne({ email: admin }, { $set: { role: "admin" } });
    const signedInAdmin = await login(admin);
    assert.equal(signedInAdmin.status, 200);
    adminToken = signedInAdmin.payload.token;
});

after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test("registration creates a member, hashes the password and preserves unique emails", async () => {
    const registered = await register(" MEMBER@EXAMPLE.TEST ", { role: "admin" });
    assert.equal(registered.status, 201);
    assert.equal(registered.payload.user.role, "user");
    assert.equal(registered.payload.user.email, member);
    assert.equal(registered.payload.user.password, undefined);
    memberId = registered.payload.user.id;
    const saved = await User.findById(memberId).select("+password");
    assert.notEqual(saved.password, password);
    assert.equal((await register(member)).status, 400);
});

test("sign-in checks credentials and returns a session accepted by My Profile", async () => {
    assert.equal((await login(member, "wrong-value")).status, 401);
    assert.equal((await request("/api/users/me")).status, 401);
    const signedIn = await login(member);
    assert.equal(signedIn.status, 200);
    memberToken = signedIn.payload.token;
    const profile = await request("/api/users/me", { token: memberToken });
    assert.equal(profile.status, 200);
    assert.equal(profile.payload.user.id, memberId);
    assert.equal(profile.payload.user.password, undefined);
});

test("profile changes use the signed-in account and require a password for email changes", async () => {
    const opts = { method: "PATCH", token: memberToken };
    const updated = await request("/api/users/me", { ...opts, body: { name: "Updated Name", role: "admin" } });
    assert.equal(updated.status, 200);
    assert.equal(updated.payload.user.name, "Updated Name");
    assert.equal(updated.payload.user.role, "user");
    assert.equal((await request("/api/users/me", { ...opts, body: { email: "updated@example.test" } })).status, 400);
    const emailChange = await request("/api/users/me", {
        ...opts, body: { email: "updated@example.test", currentPassword: password }
    });
    assert.equal(emailChange.status, 200);
    assert.equal(emailChange.payload.user.email, "updated@example.test");
});

test("only admins can manage accounts and role changes apply to active sessions", async () => {
    assert.equal((await request("/api/users", { token: memberToken })).status, 403);
    const listed = await request("/api/users", { token: adminToken });
    assert.equal(listed.status, 200);
    assert.ok(listed.payload.some((user) => user._id === memberId));
    assert.ok(listed.payload.every((user) => user.password === undefined));
    const change = await request("/api/users/" + memberId + "/role", {
        method: "PATCH", token: adminToken, body: { role: "moderator" }
    });
    assert.equal(change.status, 200);
    assert.equal((await request("/api/users/me", { token: memberToken })).payload.user.role, "moderator");
    assert.equal((await request("/api/moderation/reports", { token: memberToken })).status, 200);
});

test("sign-out revokes only the selected token", async () => {
    const extra = await login("updated@example.test");
    assert.equal(extra.status, 200);
    assert.notEqual(extra.payload.token, memberToken);
    assert.equal((await request("/auth/signout", { method: "POST", token: memberToken })).status, 200);
    assert.equal((await request("/api/users/me", { token: memberToken })).status, 401);
    assert.equal((await request("/api/users/me", { token: extra.payload.token })).status, 200);
    memberToken = extra.payload.token;
});

test("a member can delete their account and existing sessions then end", async () => {
    const opts = { method: "DELETE", token: memberToken };
    assert.equal((await request("/api/users/me", { ...opts, body: { currentPassword: "wrong" } })).status, 400);
    assert.equal((await request("/api/users/me", { ...opts, body: { currentPassword: password } })).status, 204);
    assert.equal((await request("/api/users/me", { token: memberToken })).status, 401);
    assert.equal((await login("updated@example.test")).status, 401);
});

test("an admin can remove a member and administrator accounts are protected", async () => {
    const created = await register("managed@example.test");
    assert.equal(created.status, 201);
    const opts = { method: "DELETE", token: adminToken };
    assert.equal((await request("/api/users/" + created.payload.user.id, opts)).status, 204);
    const administrator = await User.findOne({ email: admin });
    assert.equal((await request("/api/users/" + administrator._id, opts)).status, 404);
});
