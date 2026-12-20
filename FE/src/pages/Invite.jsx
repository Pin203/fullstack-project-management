import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { acceptInvitation } from "../api";
import { clearAuth, getSavedUser, isTokenValid } from "../utils/auth";

export default function Invite() {
  const navigate = useNavigate();
  const [token] = useState(() => window.location.hash.slice(1) || sessionStorage.getItem("pendingInvite"));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const signedIn = isTokenValid();

  useEffect(() => {
    if (token) sessionStorage.setItem("pendingInvite", token);
    if (window.location.hash) navigate("/invite", { replace: true });
  }, [token, navigate]);

  function leave() {
    sessionStorage.removeItem("pendingInvite");
    navigate(signedIn ? "/workspaces" : "/", { replace: true });
  }

  async function accept() {
    setBusy(true);
    try {
      await acceptInvitation(token);
      leave();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto mt-16 max-w-md space-y-5 border border-line bg-panel p-6 text-ink">
      <h1 className="text-xl font-semibold">Lời mời tham gia workspace</h1>
      {!token ? <p>Hãy mở liên kết trong email mời mới nhất.</p> : signedIn ? (
        <>
          <p>Tài khoản hiện tại {getSavedUser()?.email}</p>
          <button className="bg-neon px-4 py-2 text-void" disabled={busy} onClick={accept}>
            {busy ? "Đang xác nhận…" : "Xác nhận tham gia"}
          </button>
          <button className="block text-neon" disabled={busy} onClick={() => {
            clearAuth();
            navigate("/login");
          }}>Đổi tài khoản</button>
        </>
      ) : (
        <>
          <p>Dùng đúng email nhận lời mời. Bạn sẽ quay lại đây sau khi đăng nhập.</p>
          <div className="flex gap-5 text-neon">
            <Link to="/login">Đăng nhập</Link>
            <Link to="/register">Đăng ký</Link>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-magenta">{error}</p>}
      <button disabled={busy} onClick={leave}>Bỏ qua</button>
    </main>
  );
}
