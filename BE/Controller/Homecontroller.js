const { serverError } = require("../utils/serverError");
const Homemodel = require("../Model/Homemodel");

// Trả về mọi thứ trang chủ cần trong 1 lần gọi:
// [ { id, name, role, members, projects: [ { id, name, boards: [ { id, name, done, total } ] } ] } ]
// req.userId do Middleware/auth.js gắn vào sau khi kiểm tra token.
async function getHome(req, res) {
  try {
    const workspaces = await Homemodel.getWorkspacesByUser(req.userId);
    const projects = await Homemodel.getProjectsByWorkspaces(
      workspaces.map((w) => w.id)
    );
    const boards = await Homemodel.getBoardsWithProgress(
      projects.map((p) => p.id), req.userId
    );

    // Ghép 3 danh sách phẳng thành cây Workspace > Project > Board.
    // Number(...) vì MySQL trả SUM/COUNT dạng chuỗi hoặc số lớn.
    const result = workspaces.map((ws) => ({
      id: ws.id,
      name: ws.name,
      role: ws.role,
      isOwner: Boolean(ws.is_owner),
      members: Number(ws.members),
      projects: projects
        .filter((p) => p.workspace_id === ws.id)
        .map((p) => ({
          id: p.id,
          name: p.name,
          boards: boards
            .filter((b) => b.project_id === p.id)
            .map((b) => ({
              id: b.id,
              name: b.name,
              visibility: b.visibility,
              done: Number(b.done),
              total: Number(b.total),
            })),
        })),
    }));

    res.json(result);
  } catch (err) {
    return serverError(res, err);
  }
}

module.exports = { getHome };