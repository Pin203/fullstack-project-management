const express = require("express");
const router = express.Router();
const activityController = require("../Controller/Activitycontroller");
const auth = require("../Middleware/auth");
const { requireRole, find } = require("../Middleware/access");
router.get("/", auth, activityController.getActivities);
router.get("/", auth, requireRole("viewer", find.task("query", "taskId")), activityController.getActivities);
module.exports = router;