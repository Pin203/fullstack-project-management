const statuses = new Set(["todo", "doing", "test", "done"]);

function validPlacement(status, position) {
  return statuses.has(status) && Number.isSafeInteger(position) && position >= 0;
}

function validateNewTaskPlacement(req, res, next) {
  const { status = "todo", position = 0 } = req.body ?? {};
  if (!validPlacement(status, position)) {
    return res.status(400).json({ message: "Trạng thái hoặc vị trí thẻ không hợp lệ" });
  }
  next();
}

function validateReorder(req, res, next) {
  const items = req.body?.items;
  if (!Array.isArray(items) || !items.length ||
      !items.every((item) => validPlacement(item?.status, item?.position))) {
    return res.status(400).json({ message: "Danh sách sắp xếp thẻ không hợp lệ" });
  }
  next();
}

module.exports = { validateNewTaskPlacement, validateReorder };
