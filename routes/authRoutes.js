const express = require("express");
const { registerUser, signIn, signOut } = require("../controllers/userController");
const requireSignin = require("../middleware/requireSignin");

const router = express.Router();
router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

router.post("/users", registerUser);
router.post("/signin", signIn);
router.post("/signout", requireSignin, signOut);

// Compatibility with clients using the Part 1 sign-out response.
router.get("/signout", (req, res) => res.json({ message: "Sign out successful" }));

module.exports = router;
