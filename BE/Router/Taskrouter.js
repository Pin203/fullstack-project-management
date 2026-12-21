const express = require("express");
const router = express.Router();
const taskController = require("../Controller/Taskcontroller");
const auth = require("../Middleware/auth")
const { requireRole, find } = require("../Middleware/access");
// Khi trình duyệt gọi GET /api/tasks?boardId=... -> chạy hàm getTasks
router.get("/", auth, requireRole("viewer", find.board("query", "boardId")), taskController.getTask);
router.post("/", auth, requireRole("member", find.board("body", "boardId")), taskController.createTask);
router.put("/", auth, requireRole("member", find.task("body", "id")), taskController.updateTask);
router.put("/reorder", auth, requireRole("member", find.taskItems), taskController.reorderTasks);
router.delete("/:id", auth, requireRole("member", find.task("params", "id")), taskController.deleteTask);
router.use("/:taskId/checklist", auth, require("./checklist"));
module.exports = router;