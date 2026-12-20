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

async function sendInviteMail({ to, inviterName, workspaceName, role, token }) {
  const link = new URL("/invite", process.env.APP_URL);
  if (link.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(link.hostname)) {
    throw new Error("APP_URL cần HTTPS");
  }
  link.hash = token;
  const info = await transporter.sendMail({
    from: `"CAP" <${process.env.SMTP_USER}>`,
    to: { address: to, name: "" },
    subject: `${inviterName} mời bạn vào workspace "${workspaceName}"`,
    html: `
      <p><b>${escapeHtml(inviterName)}</b> mời bạn vào workspace <b>${escapeHtml(workspaceName)}</b>
         với vai trò <b>${escapeHtml(ROLE_LABEL[role])}</b>.</p>
      <p>Đăng nhập hoặc đăng ký bằng email này và xác nhận trong 24 giờ. Không chuyển tiếp liên kết.</p>
      <p><a href="${escapeHtml(link.href)}">Xem lời mời</a></p>
    `,
  });
  if (!info.accepted?.length) throw new Error("SMTP từ chối lời mời");
}

module.exports = { sendInviteMail };
