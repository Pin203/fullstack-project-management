const jwt = require("jsonwebtoken");

function auth(req, res, next) {
  const header = req.headers.authorization;     // frontend gửi kèm: "Bearer <token>"
  if (!header) {
    return res.status(401).json({ message: "Chưa đăng nhập" });
  }

  try {
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Token không hợp lệ" });
    }
    const data = jwt.verify(token, process.env.JWT_SECRET); // kiểm tra vé thật hay giả
    req.userId = data.id;                                   // ghi nhớ "ai đang gọi"
    next();                                                 // cho đi tiếp sang Controller
  } catch (err) {
    res.status(401).json({ message: "Token không hợp lệ" });
  }
}

module.exports = auth;