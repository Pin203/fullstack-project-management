const router = require("express").Router({ mergeParams: true });
const model = require("../Model/checklist");
const { requireRole, find } = require("../Middleware/access");
const { serverError } = require("../utils/serverError");

const task = find.task("params", "taskId");
const edit = requireRole("member", task);
async function handle(req, res) {
  const { taskId, itemId } = req.params;
  const { title, done } = req.body ?? {};
  try {
    if (itemId && !/^[1-9]\d{0,9}$/.test(itemId)) return res.sendStatus(400);
    if (req.method === "POST" || req.method === "PUT") {
      const patch = {};
      if (title !== undefined || req.method === "POST") {
        if (typeof title !== "string" || !title.trim() || title.trim().length > 255) {
          return res.status(400).json({ message: "Tên công việc cần từ 1 đến 255 ký tự" });
        }
        patch.title = title.trim();
      }
      if (typeof done === "boolean") patch.done = done;
      if (req.method === "POST") await model.add(taskId, patch.title);
      else if (!Object.keys(patch).length) return res.sendStatus(400);
      else if (!await model.change(taskId, itemId, patch)) return res.sendStatus(404);
    }
    if (req.method === "DELETE" && !await model.change(taskId, itemId, null)) {
      return res.sendStatus(404);
    }
    res.json(await model.list(taskId));
  } catch (error) {
    return serverError(res, error);
  }
}

router.get("/", requireRole("viewer", task), handle);
router.post("/", edit, handle);
router.put("/:itemId", edit, handle);
router.delete("/:itemId", edit, handle);
module.exports = router;
