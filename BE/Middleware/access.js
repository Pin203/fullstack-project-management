const { serverError } = require("../utils/serverError");
const Access = require("../Model/accessModel");
const Membershipmodel = require("../Model/membershipModel");

// Cấp bậc: số lớn hơn thì quyền lớn hơn
const RANK = { viewer: 1, member: 2, admin: 3 };
const NEED = {
  member: "Bạn chỉ có quyền xem, không được chỉnh sửa",
  admin: "Chỉ quản lí (admin) mới làm được việc này",
};

function lookup(src, key, resolve) {
  return (req) => {
    const id = req[src]?.[key];
    if (typeof id !== "string" || !id) return { errorStatus: 400, errorMessage: "Thiếu mã dữ liệu" };
    return resolve(id);
  };
}

const find = {
  board: (src, key) => lookup(src, key, (boardId) => ({ boardId })),
  task: (src, key) => lookup(src, key, async (id) => ({ boardId: await Access.boardOfTask(id) })),
  comment: (src, key) => lookup(src, key, async (id) => ({ boardId: await Access.boardOfComment(id) })),
  project: (src, key) => lookup(src, key, Access.workspaceOfProject),
  workspace: (src, key) => lookup(src, key, (id) => id),
  taskItems: async (req) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const ids = [...new Set(items.map((i) => i?.id).filter((id) => typeof id === "string" && id))];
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
    return { boardId: rows[0].board_id };
  },
};

function requireRole(minRole, findWorkspaces) {
  return async (req, res, next) => {
    try {
      const resolved = await findWorkspaces(req);
      if (resolved?.errorStatus) {
        return res.status(resolved.errorStatus).json({ message: resolved.errorMessage });
      }
      const boardScope = typeof resolved === "object";
      const workspaceId = boardScope ? null : resolved;
      if (!resolved || (boardScope && !resolved.boardId)) {
        return res.status(404).json({ message: "Không tìm thấy dữ liệu" });
      }
      const access = boardScope
        ? await Access.boardAccess(req.userId, resolved.boardId)
        : await Membershipmodel.findMembership(req.userId, workspaceId);
      if (!access || !RANK[access.role] || RANK[access.role] < RANK[minRole]) {
        return res.status(403).json({ message: access ? NEED[minRole] : "Bạn không có quyền truy cập" });
      }
      req.role = access.role;
      req.workspaceId = access.workspace_id;
      if (boardScope) req.boardId = access.board_id;
      next();
    } catch (err) {
      return serverError(res, err);
    }
  };
}

module.exports = { requireRole, find };