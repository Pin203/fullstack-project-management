const express = require("express");
const router = express.Router();
const auth = require("../Middleware/auth");
const homeController = require("../Controller/Homecontroller");

// Cần đăng nhập vì phải biết AI đang xem để chỉ trả workspace của người đó
router.get("/", auth, homeController.getHome);

module.exports = router;