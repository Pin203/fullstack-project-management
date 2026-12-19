const Workspacemodel = require('../Model/Workspacemodel')
const crypto = require("crypto");
async function getWorkspaces(req, res) {
  try {
    const workspaces = await Workspacemodel.getWorkspacesByUser(req.userId);
    res.json(workspaces);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
async function createWork(req, res) {
  try {
    const { name } = req.body; // Chỉ cần nhận name từ frontend gửi lên
    const userId = req.userId;  // Lấy ID của user đang đăng nhập từ middleware auth

    // Gọi model và chỉ truyền name và userId xuống, để MySQL tự lo phần ID
    
    const workspaceId = crypto.randomUUID();
    console.log("--> Đang tạo workspace:", { workspaceId, name, userId });
    await Workspacemodel.createWorkspaces(workspaceId, name, userId);
 
    res.status(201).json({ message: "Tạo không gian thành công" });
  } catch (err) {
    console.error("CHI TIẾT LỖI TẠO WORKSPACE:", err);
    res.status(500).json({ error: err.message });
  }
}
async function updateWork(req, res) {
  try {
    const { name, id } = req.body; // Đã bổ sung lấy thêm id từ body
    
    if (!id || !name) {
      return res.status(400).json({ message: "Thiếu id hoặc tên workspace" });
    }

    const affected = await Workspacemodel.updateWorkspaces(name, id); // Truyền đủ cả name và id xuống Model
     
    if (affected === 0) {
      return res.status(404).json({ message: "Không tìm thấy Workspaces để cập nhật" });
    }
    res.status(200).json({ message: "update thành công" });
  } catch (error) {
    res.status(500).json({ error: error.message }); // Sửa err thành error
  }
}
async function deleteWork(req, res) {
  try {
    const {id} = req.params;
   
    const affected = await Workspacemodel.deleteWorkspaces(id, req.userId);
     
    if (affected === 0) {
      return res.status(403).json({ message: "Chỉ chủ sở hữu được xóa workspace" });
    }
    res.status(200).json({ message: "xóa thành công" });
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
module.exports = { getWorkspaces, createWork,updateWork,deleteWork };