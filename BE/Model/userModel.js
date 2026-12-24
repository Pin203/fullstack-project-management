const pool = require("../config/db");

async function createUser(id, name, email, password) {
  await pool.query(
    "INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)",
    [id, name, email, password]
  );
}

async function findUserByEmail(email) {
  const [rows] = await pool.query(
    "SELECT id, name, email, password FROM users WHERE email = ?",
    [email]
  );
  return rows[0];
}
async function findUserById(id) {
  const [rows] = await pool.query(
    "SELECT id, name, email FROM users WHERE id = ?",
    [id]
  );
  return rows[0];
}

async function profile(id) {
  const [rows] = await pool.query(
    "SELECT id, name, email, created_at, avatar FROM users WHERE id = ?", [id]
  );
  return rows[0];
}

async function updateProfile(id, name, avatar) {
  if (avatar === undefined) {
    await pool.query("UPDATE users SET name = ? WHERE id = ?", [name, id]);
  } else {
    await pool.query("UPDATE users SET name = ?, avatar = ? WHERE id = ?", [name, avatar, id]);
  }
}

async function sharedAvatar(viewerId, userId) {
  const [rows] = await pool.query(
    `SELECT u.avatar FROM users u WHERE u.id = ? AND (u.id = ? OR EXISTS (
       SELECT 1 FROM memberships mine JOIN memberships other ON other.workspace_id = mine.workspace_id
       WHERE mine.user_id = ? AND other.user_id = u.id
     ))`, [userId, viewerId, viewerId]
  );
  return rows[0]?.avatar;
}

module.exports = { createUser, findUserByEmail, findUserById, profile, updateProfile, sharedAvatar };
