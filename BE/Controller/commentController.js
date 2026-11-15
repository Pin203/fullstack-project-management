const crypto = require("crypto");
const Commentmodel = require("../Model/commentModel");

async function getComments(req, res) {
  try {
    const taskId = req.query.taskId;
    if (!taskId) return res.status(400).json({ error: "Thiếu taskId" });
    res.json(await Commentmodel.getCommentsByTask(taskId));
  } catch (err) {
    res.status(500).json({ error: err.message });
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
    res.status(500).json({ error: err.message });
  }
}

async function deleteComment(req, res) {
  try {
    const affected = await Commentmodel.deleteComment(req.params.id);
    if (affected === 0) return res.status(404).json({ message: "Không tìm thấy bình luận" });
    res.status(200).json({ message: "Xóa bình luận thành công" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getComments, createComment, deleteComment };