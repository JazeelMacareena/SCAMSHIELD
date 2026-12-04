const express = require("express");
const {
    registerUser, getAllUsers, getMyProfile, updateMyProfile, deleteMyAccount, updateUserRole, deleteUser
} = require("../controllers/userController");
const requireSignin = require("../middleware/requireSignin");
const requireRole = require("../middleware/requireRole");

const router = express.Router();
router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

router.post("/", registerUser);
router.use(requireSignin);

router.route("/me").get(getMyProfile).patch(updateMyProfile).delete(deleteMyAccount);

router.use(requireRole("admin"));
router.get("/", getAllUsers);
router.patch("/:id/role", updateUserRole);
router.delete("/:id", deleteUser);

module.exports = router;
