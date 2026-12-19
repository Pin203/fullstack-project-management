const { serverError } = require("../utils/serverError");
const crypto = require("crypto");
const Membershipmodel = require("../Model/membershipModel");
const Invitationmodel = require("../Model/Invitationmodel");
const { sendInviteMail } = require("../utils/mailer");
const Usermodel = require("../Model/userModel");
const Workspacemodel = require("../Model/Workspacemodel");

const { signInvitation, readInvitation } = require("../utils/inviteToken");
const ROLES = ["admin", "member", "viewer"];

async function acceptInvitation(req, res) {
  try {
    const invite = readInvitation(req.body?.token);
    const result = invite ? await Invitationmodel.acceptInvitation(invite, req.userId) : "invalid";
    if (result === "wrongAccount") {
      return res.status(403).json({ message: "Hãy đăng nhập bằng email được mời." });
    }
    if (result !== "accepted") {
      return res.status(400).json({ message: "Lời mời không hợp lệ hoặc đã hết hạn. Hãy xin lời mời mới." });
    }
    res.json({ message: "Đã tham gia workspace." });
  } catch (err) {
    return serverError(res, err);
  }
}

async function inviteMember(req, res) {
  try {
    const { workspaceId, role, email: input } = req.body ?? {};
    const email = typeof input === "string" ? input.trim().toLowerCase() : "";
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ||
        typeof workspaceId !== "string" || !workspaceId || !ROLES.includes(role)) {
      return res.status(400).json({ message: "Email, workspace hoặc vai trò không hợp lệ" });
    }
    const invite = { id: crypto.randomUUID(), email, workspaceId, role, invitedBy: req.userId };
    const result = await Invitationmodel.createInvitation(invite);
    if (result === "forbidden") {
      return res.status(403).json({ message: "Bạn không có quyền gửi hoặc thay thế lời mời này" });
    }
    if (result === "member") {
      return res.status(400).json({ message: "Người này đã ở trong workspace" });
    }

    const inviter = await Usermodel.findUserById(req.userId);
    const workspace = await Workspacemodel.findWorkspaceById(workspaceId);
    try {
      await sendInviteMail({
        to: email,
        inviterName: inviter?.name || "Một thành viên",
        workspaceName: workspace?.name || "workspace",
        role,
        token: signInvitation(invite),
      });
    } catch {
      return res.status(502).json({ message: "Không gửi được email. Hãy gửi lại lời mời." });
    }
    res.status(201).json({
      message: "Đã gửi email. Người nhận cần xác nhận trong 24 giờ.",
      status: "pending",
      mailSent: true,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "Đã mời email này rồi" });
    }
    return serverError(res, err);
  }
}

// Xem thành viên của workspace (chỉ thành viên của workspace đó mới xem được)
async function getMembers(req, res) {
  try {
    const { workspaceId } = req.params;
    const me = await Membershipmodel.findMembership(req.userId, workspaceId);
    if (!me) {
      return res.status(403).json({ message: "Bạn không thuộc workspace này" });
    }
    const members = await Membershipmodel.getMembersByWorkspace(workspaceId);
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Đổi vai trò (chỉ admin)
async function updateRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: "Vai trò không hợp lệ" });
    }

    const result = await Membershipmodel.changeMembership(id, req.userId, role);
    if (result === "missing") {
      return res.status(404).json({ message: "Không tìm thấy thành viên" });
    }
    if (result === "forbidden") {
      return res.status(403).json({ message: "Bạn không có quyền đổi vai trò này" });
    }
    res.json({ message: "Cập nhật vai trò thành công" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Xóa thành viên hoặc tự rời workspace
async function removeMember(req, res) {
  try {
    const { id } = req.params;

    const result = await Membershipmodel.changeMembership(id, req.userId, null);
    if (result === "missing") {
      return res.status(404).json({ message: "Không tìm thấy thành viên" });
    }
    if (result === "forbidden") {
      return res.status(403).json({ message: "Bạn không có quyền xóa thành viên này" });
    }
    res.json({ message: "Xóa thành viên thành công" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function transferOwner(req, res) {
  try {
    const result = await Membershipmodel.transferOwner(req.params.id, req.userId);
    if (result === "forbidden") return res.status(403).json({ message: "Chỉ chủ sở hữu được chuyển quyền" });
    if (result !== "ok") return res.status(400).json({ message: "Hãy chọn một Admin khác trong workspace" });
    res.json({ message: "Đã chuyển quyền sở hữu" });
  } catch (err) {
    return serverError(res, err);
  }
}

module.exports = { transferOwner, inviteMember, acceptInvitation, getMembers, updateRole, removeMember };