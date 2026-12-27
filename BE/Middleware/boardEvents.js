const { boardAccess } = require("../Model/accessModel");
const streams = new Set();

function subscribe(req, res) {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-store",
    "X-Accel-Buffering": "no",
  });
  res.write("data: ready\n\n");
  const client = { role: req.role, board: req.boardId, user: req.userId, res };
  streams.add(client);
  const heartbeat = setInterval(() => res.write(": keepalive\n\n"), 20000);
  const expiry = setTimeout(() => res.end(), 120000);
  res.on("close", () => {
    streams.delete(client);
    clearInterval(heartbeat);
    clearTimeout(expiry);
  });
}

// Chỉ phát tín hiệu. Dữ liệu vẫn được tải qua các API có phân quyền.
async function notify(client, membershipChanged) {
  try {
    const allowed = await boardAccess(client.user, client.board);
    if (!streams.has(client)) return;
    if (!allowed) return client.res.end("data: revoked\n\n");
    if (!membershipChanged || allowed.role !== client.role) {
      client.role = allowed.role;
      client.res.write("data: refresh\n\n");
    }
  } catch {
    client.res.end();
  }
}

function publishChanges(req, res, next) {
  if (["POST", "PUT", "DELETE"].includes(req.method)) {
    res.once("finish", () => {
      if (res.statusCode >= 300) return;
      const membershipChanged = req.path.startsWith("/api/membership/") || req.path.startsWith("/api/works/");
      for (const client of streams) {
        if (client.board === req.boardId || membershipChanged) notify(client, membershipChanged);
      }
    });
  }
  next();
}

module.exports = { publishChanges, subscribe };
