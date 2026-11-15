const express = require("express");
const router = express.Router();
const { requireRole, find } = require("../Middleware/access");
const projectController = require("../Controller/Projectcontroller");
const auth = require("../Middleware/auth");

router.get("/", auth, requireRole("viewer", find.workspace("query", "workspacesId")), projectController.getProject);
router.post("/", auth, requireRole("admin", find.workspace("body", "workspacesId")), projectController.createProject);
router.put("/", auth, requireRole("admin", find.project("body", "id")), projectController.updateproject);
router.delete("/:id", auth, requireRole("admin", find.project("params", "id")), projectController.deleteproject);


// Khi trình duyệt gọi POST /api/tasks (kèm dữ liệu trong body) -> chạy hàm createTask

module.exports = router;