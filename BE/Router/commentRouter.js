const express = require("express");
const router = express.Router();
const commentController = require("../Controller/commentController");
const auth = require("../Middleware/auth");
const { requireRole, find } = require("../Middleware/access");
router.get("/", auth, requireRole("viewer", find.task("query", "taskId")), commentController.getComments);
router.post("/", auth, requireRole("member", find.task("body", "taskId")), commentController.createComment);
router.delete("/:id", auth, requireRole("member", find.comment("params", "id")), commentController.deleteComment);
module.exports = router;