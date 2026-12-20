const { serverError } = require("../utils/serverError");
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
  taskItems: async (req) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const ids = [...new Set(items.map((i) => i?.id).filter(Boolean))];
    if (ids.length === 0 || ids.length !== items.length) {
      return { errorStatus: 400, errorMessage: "Danh sách items không hợp lệ" };
    }
    const rows = await Access.tasksScopeInfo(ids);
    if (rows.length !== ids.length) {
      return { errorStatus: 404, errorMessage: "Có task không tồn tại" };
    }
    if (new Set(rows.map((r) => r.board_id)).size > 1) {
      return { errorStatus: 400, errorMessage: "Không thể kéo thả task giữa các bảng khác nhau" };
    }
    return [...new Set(rows.map((r) => r.workspace_id))];
  },
};

function requireRole(minRole, findWorkspaces) {
  return async (req, res, next) => {
    try {
      const resolved = await findWorkspaces(req);
      if (resolved && typeof resolved === "object" && !Array.isArray(resolved) && resolved.errorStatus) {
        return res.status(resolved.errorStatus).json({ message: resolved.errorMessage });
      }
      const ids = [].concat(resolved).filter(Boolean);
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
        req.workspaceId = workspaceId;
      }
      next();
    } catch (err) {
      return serverError(res, err);
    }
  };
}

module.exports = { requireRole, find };