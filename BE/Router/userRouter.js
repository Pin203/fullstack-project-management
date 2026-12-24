const express = require("express");
const router = express.Router();
const userController = require("../Controller/userController");

router.post("/register", userController.register);
router.post("/login", userController.login);
router.post("/google", userController.googleLogin);
const auth = require("../Middleware/auth");
const profile = require("../Controller/profileController");
router.get("/me", auth, profile.get);
router.put("/me", auth, profile.update);
router.get("/:id/avatar", auth, profile.avatar);
module.exports = router;
