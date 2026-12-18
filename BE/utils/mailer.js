const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const ROLE_LABEL = { admin: "Quản lí", member: "Thành viên", viewer: "Chỉ xem" };

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Gửi mail mời. Lỗi gửi mail không được làm hỏng việc mời, nên bắt lỗi ở nơi gọi.
async function sendInviteMail({ to, inviterName, workspaceName, role, hasAccount }) {
  const link = hasAccount
  ? `${process.env.APP_URL}/workspaces`
  : `${process.env.APP_URL}/register?email=${encodeURIComponent(to)}`;
  await transporter.sendMail({
    from: `"CAP" <${process.env.SMTP_USER}>`,
    to,
    subject: `${inviterName} mời bạn vào workspace "${workspaceName}"`,
    html: `
      <p>Xin chào,</p>
      <p><b>${escapeHtml(inviterName)}</b> mời bạn tham gia workspace <b>${escapeHtml(workspaceName)}</b>
         với vai trò <b>${escapeHtml(ROLE_LABEL[role] ?? role)}</b>.</p>
      <p>${
        hasAccount
          ? "Bạn đã được thêm vào workspace, đăng nhập để xem."
          : `Hãy đăng ký bằng đúng email này (${escapeHtml(to)}) để tự động vào workspace.`
      }</p>
      <p><a href="${escapeHtml(link)}">${hasAccount ? "Mở CAP" : "Đăng ký ngay"}</a></p>
    `,
  });
}

module.exports = { sendInviteMail };