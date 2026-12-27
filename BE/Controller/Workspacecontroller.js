const { serverError } = require("../utils/serverError");
const Workspacemodel = require('../Model/Workspacemodel')
const crypto = require("crypto");
async function getWorkspaces(req, res) {
  try {
    const workspaces = await Workspacemodel.getWorkspacesByUser(req.userId);
    res.json(workspaces);
  } catch (err) {
    return serverError(res, err);
  }
}
function workspaceName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  return [...name].length <= 255 ? name : "";
}

async function createWork(req, res) {
  try {
    const name = workspaceName(req.body?.name);
    if (!name) return res.status(400).json({ message: "Tên workspace cần từ 1 đến 255 ký tự" });
    const userId = req.userId;  // Lấy ID của user đang đăng nhập từ middleware auth

    // Gọi model và chỉ truyền name và userId xuống, để MySQL tự lo phần ID
    
    const workspaceId = crypto.randomUUID();
    await Workspacemodel.createWorkspaces(workspaceId, name, userId);
 
    res.status(201).json({ message: "Tạo không gian thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}
async function updateWork(req, res) {
  try {
    const id = req.body?.id;
    const name = workspaceName(req.body?.name);
    if (!id) return res.status(400).json({ message: "Thiếu ID workspace" });
    if (!name) return res.status(400).json({ message: "Tên workspace cần từ 1 đến 255 ký tự" });

    const affected = await Workspacemodel.updateWorkspaces(name, id); // Truyền đủ cả name và id xuống Model
     
    if (affected === 0) {
      return res.status(404).json({ message: "Không tìm thấy Workspaces để cập nhật" });
    }
    res.status(200).json({ message: "update thành công" });
  } catch (error) {
    return serverError(res, error);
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
    return serverError(res, err);
  }
}
module.exports = { getWorkspaces, createWork,updateWork,deleteWork };