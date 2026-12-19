const { createHmac } = require("node:crypto");
const jwt = require("jsonwebtoken");

// Không dùng khóa đăng nhập trực tiếp để ký lời mời.
function inviteKey() {
  return createHmac("sha256", process.env.JWT_SECRET).update("workspace-invite/v1").digest();
}

function signInvitation({ id, workspaceId, role, invitedBy }) {
  return jwt.sign({ id, workspaceId, role, invitedBy }, inviteKey(), {
    algorithm: "HS256", audience: "workspace-invite", expiresIn: "24h",
  });
}

function readInvitation(token) {
  const key = inviteKey();
  try {
    return jwt.verify(token, key, { algorithms: ["HS256"], audience: "workspace-invite" });
  } catch {
    return null;
  }
}

module.exports = { signInvitation, readInvitation };
