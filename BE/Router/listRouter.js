const router = require("express").Router({ mergeParams: true });
const auth = require("../Middleware/auth");
const { requireRole, find } = require("../Middleware/access");
const model = require("../Model/listModel");

const board = find.board("params", "boardId");
const edit = requireRole("member", board);
const validName = (s) => typeof s === "string" && s.trim().length > 0 && s.trim().length <= 100;

function respond(action) {
  return async (req, res) => {
    try {
      const result = await action(req.params.boardId, req.params.id, req.body ?? {});
      if (!result) return res.status(400).json({ message: "Tên cột cần từ 1 đến 100 ký tự hoặc dữ liệu không hợp lệ" });
      if (result.error) return res.status(409).json({ message: result.error });
      res.status(req.method === "POST" ? 201 : 200).json(result.lists);
    } catch (err) {
      if (process.env.NODE_ENV === "development") console.error(err);
      res.status(500).json({ message: "Không thể xử lý cột trên bảng" });
    }
  };
}

router.use(auth);
router.get("/", requireRole("viewer", board), respond(async (boardId) => ({
  lists: await model.getLists(boardId),
})));
router.post("/", edit, respond((boardId, id, { name }) =>
  validName(name) && model.createList(boardId, name.trim())));
router.put("/order", edit, respond((boardId, id, { ids }) =>
  Array.isArray(ids) && model.reorderLists(boardId, ids)));
router.put("/:id", edit, respond((boardId, id, { name, isDone }) => {
  if (name === undefined && isDone === undefined) return null;
  if (name !== undefined && !validName(name)) return null;
  if (isDone !== undefined && typeof isDone !== "boolean") return null;
  return model.editList(boardId, id, { name: name?.trim(), isDone });
}));
router.delete("/:id", edit, respond(model.deleteList));
module.exports = router;
