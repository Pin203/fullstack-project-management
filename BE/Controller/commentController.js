const { serverError } = require("../utils/serverError");
const crypto = require("crypto");
const Commentmodel = require("../Model/commentModel");

async function getComments(req, res) {
  try {
    const taskId = req.query.taskId;
    if (!taskId) return res.status(400).json({ error: "Thiếu taskId" });
    res.json(await Commentmodel.getCommentsByTask(taskId));
  } catch (err) {
    return serverError(res, err);
  }
}

async function createComment(req, res) {
  try {
    const { taskId, content } = req.body;
    if (!taskId || !content?.trim()) {
      return res.status(400).json({ error: "Thiếu taskId hoặc nội dung" });
    }
    const id = crypto.randomUUID();
    await Commentmodel.createComment(id, taskId, req.userId, content.trim());
    res.status(201).json({ id, message: "Thêm bình luận thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}

async function deleteComment(req, res) {
  try {
    const comment = await Commentmodel.findCommentById(req.params.id);
    if (!comment) return res.status(404).json({ message: "Không tìm thấy bình luận" });
    if (comment.user_id !== req.userId && req.role !== "admin") {
      return res.status(403).json({ message: "Bạn chỉ được xóa bình luận của chính mình" });
    }
    await Commentmodel.deleteComment(req.params.id);
    res.status(200).json({ message: "Xóa bình luận thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}

module.exports = { getComments, createComment, deleteComment };