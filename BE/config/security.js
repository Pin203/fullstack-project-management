const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

module.exports = function security(app, env = process.env) {
  if (env.NODE_ENV !== "production") {
    app.use(cors());
    return;
  }
  if (!env.APP_URL?.startsWith("https://") || new URL(env.APP_URL).origin !== env.APP_URL) {
    throw new Error("APP_URL phải là địa chỉ HTTPS của frontend, không có đường dẫn hoặc dấu / cuối");
  }
  if ((env.JWT_SECRET?.trim().length || 0) < 32) {
    throw new Error("Cần JWT_SECRET ngẫu nhiên tối thiểu 32 ký tự");
  }
  if (env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: env.APP_URL }));
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  const limit = (count) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: count,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Quá nhiều yêu cầu. Vui lòng thử lại sau." },
  });
  app.post(["/api/users/login", "/api/users/google"], limit(40));
  app.post("/api/users/register", limit(10));
  app.post("/api/membership/invite", limit(20));
};
