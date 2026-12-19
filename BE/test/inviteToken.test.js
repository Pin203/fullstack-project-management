const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const jwt = require("jsonwebtoken");
const { readInvitation, signInvitation } = require("../utils/inviteToken");
const { createToken } = require("../utils/token");

test("Lời mời hết hạn sau 24 giờ và không dùng thay JWT đăng nhập", (t) => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomUUID();
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  const invite = { id: randomUUID(), workspaceId: randomUUID(), invitedBy: randomUUID(), role: "viewer" };
  const token = signInvitation(invite);
  const claims = readInvitation(token);
  for (const [key, value] of Object.entries(invite)) assert.equal(claims[key], value);
  assert.equal(claims.exp - claims.iat, 86400);
  assert.throws(() => jwt.verify(token, process.env.JWT_SECRET), /invalid signature/);
  assert.equal(readInvitation(createToken(invite.invitedBy)), null);
  assert.equal(readInvitation(token + "x"), null);
  t.mock.method(Date, "now", () => claims.exp * 1000);
  assert.equal(readInvitation(token), null);
});
