const { validDueDate } = require("../utils/dueDate");
const { serverError } = require("../utils/serverError");
const crypto = require("crypto");
const Taskmodel = require("../Model/Taskmodel");
const Membershipmodel = require("../Model/membershipModel");

function validTitle(title) {
  return typeof title === "string" && title.trim().length > 0;
}

async function checkAssignee(assigneeId, workspaceId) {
  if (!assigneeId) return null;
  const member = await Membershipmodel.findMembership(assigneeId, workspaceId);
  if (!member || member.role === "viewer") {
    return "Người được giao phải là thành viên có quyền chỉnh sửa trong workspace";
  }
  return null;
}


async function getTask(req, res) {

  try {
    // Lấy giá trị boardId từ URL
    // ví dụ URL: /api/tasks?boardId=b1 -> boardId sẽ = "b1"
    const boardId = req.query.boardId;
    // Gọi xuống Model, đưa boardId vào, nhờ Model đi hỏi database
    // -> đi tới Taskmodel.js, chạy hàm getTasksByBoard(boardId)
    // -> Model sẽ chạy SQL: SELECT * FROM tasks WHERE board_id = boardId
    const task = await Taskmodel.getTasksByBoard(boardId);
    // Trả kết quả (mảng các task) về cho trình duyệt, dạng JSON
    // -> đi ngược lên Router -> lên trình duyệt, hiện lên màn hình
    res.json(task)
  } catch (err) {
    return serverError(res, err);
  }
}
async function createTask(req, res) {
  try {
    // lấy giá trị 
    const { id, title, boardId, assigneeId = null, status = "todo", position = 0 } = req.body;
    if (!validTitle(title)) {
      return res.status(400).json({ message: "Tiêu đề thẻ không được để trống" });
    }
    const errMsg = await checkAssignee(assigneeId, req.workspaceId);
    if (errMsg) return res.status(400).json({ message: errMsg });
    const taskId = id || crypto.randomUUID();
    // gửi xuống model 
    const created = await Taskmodel.createTask(
      taskId, title.trim(), boardId, assigneeId || null, status, position, req.body.listId
    );
    if (!created) return res.status(400).json({ message: "Cột hoặc vị trí không hợp lệ" });


    res.status(201).json({ id: taskId, message: "Tạo task thành công" });
  } catch (err) {
    return serverError(res, err);
  }

}
async function updateTask(req, res) {

  try {
    const { id, ...fields } = req.body;
    if (!id) return res.status(400).json({ error: "Thiếu id task" });
    if ((fields.startDate !== undefined && !validDueDate(fields.startDate)) ||
        (fields.startDate && fields.dueDate && fields.startDate > fields.dueDate) ||
        (fields.dueDate !== undefined && !validDueDate(fields.dueDate))) {
      return res.status(400).json({ message: "Khoảng ngày không hợp lệ" });
    }
    if (fields.labels !== undefined) {
      const allowed = new Set(["urgent", "bug", "feature", "review", "docs", "idea"]);
      if (!Array.isArray(fields.labels) || fields.labels.length > allowed.size ||
          fields.labels.some((label) => !allowed.has(label))) {
        return res.status(400).json({ message: "Nhãn không hợp lệ" });
      }
      fields.labels = [...new Set(fields.labels)].join(",");
    }
    if (fields.title !== undefined) {
      if (!validTitle(fields.title)) {
        return res.status(400).json({ message: "Tiêu đề thẻ không được để trống" });
      }
      fields.title = fields.title.trim();
    }
    if (fields.assigneeId !== undefined) {
      const errMsg = await checkAssignee(fields.assigneeId, req.workspaceId);
      if (errMsg) return res.status(400).json({ message: errMsg });
      if (!fields.assigneeId) fields.assigneeId = null;
    }
    const affected = await Taskmodel.updateTask(id, fields, req.userId);
    if (affected === -1) return res.status(400).json({ message: "Khoảng ngày không hợp lệ" });
    if (affected === 0) {
      return res.status(404).json({ message: "Không tìm thấy task để cập nhật" });
    }
    res.status(200).json({ message: "update thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}
async function deleteTask(req, res) {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "Thiếu id task" });
    }
    const affected = await Taskmodel.deleteTask(id);
    if (affected === 0) {
      return res.status(404).json({ message: "Không tìm thấy task để xóa" });
    }
    res.status(200).json({ message: "Xóa task thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}
async function reorderTasks(req, res) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: "Thiếu items" });
    }
    const moved = await Taskmodel.reorderTasks(items, req.userId);
    if (!moved) return res.status(400).json({ message: "Thẻ, cột hoặc vị trí không hợp lệ" });
    res.status(200).json({ message: "Cập nhật thứ tự thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}


module.exports = { getTask, createTask, updateTask, deleteTask, reorderTasks };

