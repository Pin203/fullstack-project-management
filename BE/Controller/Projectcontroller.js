const { randomUUID } = require("node:crypto");
const { serverError } = require("../utils/serverError");
const Projectmodel = require("../Model/Projectmodel")


async function getProject(req, res) {

    try {
        // Lấy giá trị boardId từ URL

        const WorkspacesId = req.query.workspacesId;

        // Gọi xuống Model, đưa boardId vào, nhờ Model đi hỏi database

        const project = await Projectmodel.getProjecByworks(WorkspacesId);
        // Trả kết quả (mảng các task) về cho trình duyệt, dạng JSON
        // -> đi ngược lên Router -> lên trình duyệt, hiện lên màn hình
        res.json(project)
    } catch (err) {
        return serverError(res, err);
    }
}
function projectName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  return [...name].length <= 255 ? name : "";
}

async function createProject(req, res) {
  try {
    const id = req.body.id ?? randomUUID();
    const name = projectName(req.body.name);
    if (typeof id !== "string" || !id.trim() || id.length > 36) {
      return res.status(400).json({ message: "ID dự án không hợp lệ" });
    }
    if (!name) {
      return res.status(400).json({ message: "Tên dự án cần từ 1 đến 255 ký tự" });
    }
    await Projectmodel.creatproject(id, name, req.workspaceId);
    return res.status(201).json({ id, message: "Tạo dự án thành công" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Dự án đã tồn tại" });
    return serverError(res, err);
  }
}

async function updateproject(req, res) {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: "Thiếu ID dự án" });
    const name = projectName(req.body.name);
    if (!name) {
      return res.status(400).json({ message: "Tên dự án cần từ 1 đến 255 ký tự" });
    }
    const affected = await Projectmodel.updateproject(name, id);
    if (affected === 0) {
      return res.status(404).json({ message: "Không tìm thấy dự án để cập nhật" });
    }
    return res.status(200).json({ message: "Cập nhật dự án thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}

async function deleteproject(req, res) {
  try {
    const {id} = req.params;

    const result = await Projectmodel.deleteproject(id, req.workspaceId);
    if (result === "last") {
      return res.status(409).json({ message: "Workspace cần giữ ít nhất một dự án" });
    }

    if (result === "hasBoards") {
      return res.status(409).json({ message: "Dự án vẫn còn bảng. Hãy chuyển hoặc xóa các bảng trước khi xóa dự án." });
    }
    if (result === "missing") {
      return res.status(404).json({ message: "Không tìm thấy project để xóa" });
    }
    res.status(200).json({ message: "xóa thành công" });
  } catch (err) {
    return serverError(res, err);
  }
}
module.exports ={
getProject,
createProject,
updateproject,
deleteproject
}
