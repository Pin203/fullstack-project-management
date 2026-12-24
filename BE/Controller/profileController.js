const users = require("../Model/userModel");
const { serverError } = require("../utils/serverError");
const { avatarUrl, decodeAvatar } = require("../utils/avatar");

async function get(req, res) {
  try {
    const user = await users.profile(req.userId);
    if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản" });
    res.set("Cache-Control", "private, no-store").json({ ...user, avatar: avatarUrl(user.avatar) });
  } catch (err) {
    return serverError(res, err);
  }
}

async function update(req, res) {
  const { name, avatar } = req.body ?? {};
  if (typeof name !== "string" || !name.trim() || name.trim().length > 255) {
    return res.status(400).json({ message: "Tên hiển thị cần từ 1 đến 255 ký tự" });
  }
  const photo = avatar == null ? avatar : decodeAvatar(avatar);
  if (avatar != null && !photo) {
    return res.status(400).json({ message: "Ảnh không hợp lệ. Hãy chọn ảnh khác." });
  }
  try {
    await users.updateProfile(req.userId, name.trim(), photo);
    return get(req, res);
  } catch (err) {
    return serverError(res, err);
  }
}

async function avatar(req, res) {
  try {
    const bytes = await users.sharedAvatar(req.userId, req.params.id);
    res.set("Cache-Control", "private, no-cache").vary("Authorization")
      .json({ avatar: avatarUrl(bytes) });
  } catch (err) {
    return serverError(res, err);
  }
}

module.exports = { get, update, avatar };
