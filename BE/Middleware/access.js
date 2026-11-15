const Access = require("../Model/accessModel");
const Membershipmodel = require("../Model/membershipModel");

// Cấp bậc: số lớn hơn thì quyền lớn hơn
const RANK = { viewer: 1, member: 2, admin: 3 };
const NEED = {
  member: "Bạn chỉ có quyền xem, không được chỉnh sửa",
  admin: "Chỉ quản lí (admin) mới làm được việc này",
};

// Cách dùng trong router:
//   requireRole("member", find.task("body", "id"))
// nghĩa là: người gọi phải là member trở lên của workspace chứa thẻ có id lấy từ req.body.id
const find = {
  board: (src, key) => (req) => Access.workspaceOfBoard(req[src][key]),
  project: (src, key) => (req) => Access.workspaceOfProject(req[src][key]),
  task: (src, key) => (req) => Access.workspaceOfTask(req[src][key]),
  comment: (src, key) => (req) => Access.workspaceOfComment(req[src][key]),
  workspace: (src, key) => (req) => req[src][key], // đã là id workspace
  // kéo thả: body.items = [{ id, status, position }, ...]
  taskItems: (req) =>
    Access.workspacesOfTasks((req.body.items || []).map((i) => i.id)),
};

function requireRole(minRole, findWorkspaces) {
  return async (req, res, next) => {
    try {
      const ids = [].concat(await findWorkspaces(req)).filter(Boolean);
      if (ids.length === 0) {
        return res.status(404).json({ message: "Không tìm thấy dữ liệu" });
      }
      for (const workspaceId of ids) {
        const m = await Membershipmodel.findMembership(req.userId, workspaceId);
        if (!m) {
          return res.status(403).json({ message: "Bạn không thuộc workspace này" });
        }
        if (RANK[m.role] < RANK[minRole]) {
          return res.status(403).json({ message: NEED[minRole] });
        }
        req.role = m.role; // để controller biết vai trò của người gọi
      }
      next();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
}

module.exports = { requireRole, find };