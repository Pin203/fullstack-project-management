import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../api";
import GoogleButton from "../components/GoogleButton";
import { ArrowLeftIcon, EyeIcon, EyeOffIcon } from "../components/Icons";
import { setAuth } from "../utils/auth";

const inputClass =
  "w-full border border-line bg-void px-3 py-2.5 text-sm text-ink placeholder:text-dim/50 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const data = await login(email.trim(), password);
      setAuth(data.token, data.user);
      navigate(sessionStorage.getItem("pendingInvite") ? "/invite" : "/workspaces");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-5 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-mono text-xs text-dim transition-colors hover:text-neon"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>Trang chủ</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2">
            <img src="/image/capribr.png" alt="Cap" className="h-7 w-7 object-cover" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
              Cap
            </span>
          </Link>
        </div>

        <div className="chamfer-lg bg-neon/40 p-px shadow-glow">
          <form onSubmit={handleSubmit} className="chamfer-lg space-y-5 bg-panel p-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-neon">
                // Xác thực tài khoản
              </p>
              <h1 className="mt-1 text-2xl font-semibold">Đăng nhập</h1>
              <p className="mt-1 text-sm text-dim">Tiếp tục vào bảng công việc của bạn.</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm text-dim">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="ten@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm text-dim">
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-dim transition-colors hover:text-neon"
                  aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPw ? (
                    <EyeOffIcon className="h-4 w-4" />
                  ) : (
                    <EyeIcon className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="border border-magenta/40 bg-magenta/10 px-3 py-2 font-mono text-xs text-magenta">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="chamfer w-full bg-neon py-2.5 text-sm font-bold text-void transition-colors hover:bg-white focus-visible:bg-white focus-visible:outline-none disabled:opacity-50"
            >
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>

            <div className="flex items-center gap-3 text-xs font-mono text-dim">
              <span className="h-px flex-1 bg-line" />
              hoặc
              <span className="h-px flex-1 bg-line" />
            </div>

            <GoogleButton onError={setError} />

            <p className="text-center text-sm text-dim">
              Chưa có tài khoản?{" "}
              <Link to="/register" className="text-neon hover:underline">
                Đăng ký
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}

export default Login;
