const permissions = require("../Model/boardPermissions");
const { serverError } = require("../utils/serverError");
const Boabrmodel = require("../Model/Boabrmodel");


async function getBoabr(req, res) {

    try {
        // Lấy giá trị boardId từ URL
        
        const projectId = req.query.projectId;
        
        // Gọi xuống Model, đưa boardId vào, nhờ Model đi hỏi database
       
        const board = await Boabrmodel.getboardIdbuyProject(projectId, req.userId);
        // Trả kết quả (mảng các task) về cho trình duyệt, dạng JSON
        // -> đi ngược lên Router -> lên trình duyệt, hiện lên màn hình
        res.json(board)
    } catch (err) {
        return serverError(res, err);
    }
}
async function createBoabr(req, res) {
    try {
        // lấy giá trị 
        const { id, name, projectId, visibility = "private" } = req.body;
        if (!["workspace", "private"].includes(visibility) || typeof id !== "string" || !id ||
            typeof name !== "string" || !name.trim()) {
          return res.status(400).json({ message: "Thông tin bảng không hợp lệ" });
        }
        // gửi xuống model 
        const created = await Boabrmodel.creatboabr(id, name.trim(), projectId, visibility, req.userId);
        if (!created) return res.status(403).json({ message: "Không có quyền tạo bảng" });

        res.status(201).json({ message: "Tạo bảng thành công" });
    } catch (err) {
        return serverError(res, err);
    }

}
async function getBoardById(req, res) {
  try {
    const board = await Boabrmodel.getBoardById(req.params.id);
    if (!board) return res.status(404).json({ message: "Không tìm thấy bảng" });
    res.json({ ...board, role: req.role });
  } catch (err) {
    return serverError(res, err);
  }
}
async function getMembers(req, res) {
  try {
    res.json(await Boabrmodel.getMembersByBoard(req.params.id));
  } catch (err) {
    return serverError(res, err);
  }
}

async function getAccess(req, res) {
  try {
    res.json(await permissions.candidates(req.boardId, req.workspaceId, req.userId));
  } catch (err) {
    return serverError(res, err);
  }
}

function manage(type) {
  return async (req, res) => {
    const { membershipId, role, visibility, name } = req.body ?? {};
    if ((type === "visibility" && !["private", "workspace"].includes(visibility)) ||
        (type === "rename" && (typeof name !== "string" || !name.trim())) ||
        (type === "grant" && (typeof membershipId !== "string" || !membershipId ||
          ![null, "viewer", "member", "admin"].includes(role)))) {
      return res.status(400).json({ message: "Thông tin bảng không hợp lệ" });
    }
    try {
      const ok = await permissions.manage(req, { type, membershipId, role, visibility, name });
      if (!ok) return res.status(403).json({ message: "Không thể thay đổi bảng với quyền hiện tại" });
      res.json({ success: true });
    } catch (err) {
      return serverError(res, err);
    }
  };
}

module.exports = { getBoabr, createBoabr, getBoardById, getMembers, getAccess, manage };
