import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getHome,
  getWorkspaceMembers,
  inviteMember,
  changeRole,
  removeMember,
} from "../api";

const ROLES = [
  { value: "admin", label: "Quản lí", hint: "Làm mọi việc và quản lý thành viên" },
  { value: "member", label: "Thành viên", hint: "Tạo, sửa, kéo thẻ, giao việc, bình luận" },
  { value: "viewer", label: "Chỉ xem", hint: "Chỉ xem, không sửa được gì" },
];
const label = (v) => ROLES.find((r) => r.value === v)?.label ?? v;

function getMyId() {
  try {
    return JSON.parse(localStorage.getItem("user"))?.id;
  } catch {
    return undefined;
  }
}

const selectClass =
  "border border-line bg-void px-2 py-1.5 font-mono text-xs text-ink focus:border-neon focus:outline-none";

function Members() {
  const { id } = useParams(); // id workspace, từ địa chỉ /workspaces/:id/members
  const [ws, setWs] = useState(undefined); // undefined = đang tải, null = không thấy
  const [members, setMembers] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [tick, setTick] = useState(0); // tăng lên để tải lại danh sách
  const myId = getMyId();

  useEffect(() => {
    let alive = true;
    Promise.all([getHome(), getWorkspaceMembers(id)])
      .then(([home, list]) => {
        if (!alive) return;
        setWs(home.find((w) => String(w.id) === id) ?? null);
        setMembers(list);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id, tick]);

  const reload = () => setTick((t) => t + 1);
  const isAdmin = ws?.role === "admin";

  async function handleInvite(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const r = await inviteMember(email.trim(), id, role);
      setNotice(r.message);
      setEmail("");
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRole(m, newRole) {
    setError("");
    setNotice("");
    try {
      await changeRole(m.id, newRole);
    } catch (err) {
      setError(err.message);
    }
    reload(); // lỗi thì tải lại để ô chọn về đúng vai trò cũ
  }

  async function handleRemove(m) {
    if (!window.confirm(`Xóa ${m.name} khỏi workspace?`)) return;
    setError("");
    setNotice("");
    try {
      await removeMember(m.id);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-3xl">
      <Link to="/workspaces" className="font-mono text-xs text-neon hover:underline">
        ← Quay lại
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">
        Thành viên{ws ? ` · ${ws.name}` : ""}
      </h1>
      {ws && (
        <p className="mt-1 text-sm text-dim">Vai trò của bạn: {label(ws.role)}</p>
      )}

      {error && <p className="mt-3 font-mono text-sm text-magenta">{error}</p>}
      {notice && <p className="mt-3 font-mono text-sm text-neon">{notice}</p>}

      {/* Mời thành viên (chỉ admin) */}
      {isAdmin && (
        <form
          onSubmit={handleInvite}
          className="mt-6 space-y-3 border border-line bg-panel p-4"
        >
          <p className="font-mono text-xs uppercase text-dim">Mời bằng email</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@email.com"
              className="min-w-0 flex-1 border border-line bg-void px-3 py-2 text-sm text-ink placeholder:text-dim/60 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={selectClass}
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="chamfer bg-neon px-5 py-2 text-sm font-bold text-void transition-colors hover:bg-white focus-visible:bg-white focus-visible:outline-none"
            >
              Mời
            </button>
          </div>
          <ul className="space-y-1 font-mono text-xs text-dim">
            {ROLES.map((r) => (
              <li key={r.value}>
                <span className="text-ink">{r.label}:</span> {r.hint}
              </li>
            ))}
          </ul>
        </form>
      )}

      {/* Danh sách thành viên */}
      <div className="mt-8">
        {members === null && !error && <p className="text-sm text-dim">Đang tải...</p>}
        {ws === null && (
          <p className="text-sm text-dim">Không tìm thấy workspace này.</p>
        )}

        <ul>
          {(members ?? []).map((m) => {
            const isMe = m.user_id === myId;
            return (
              <li
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 last:border-none"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="chamfer flex h-9 w-9 shrink-0 items-center justify-center bg-neon/15 font-mono text-sm text-neon">
                    {m.name?.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {m.name}
                      {isMe && <span className="ml-2 font-mono text-xs text-dim">(bạn)</span>}
                    </p>
                    <p className="truncate font-mono text-xs text-dim">{m.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {isAdmin && !isMe ? (
                    <>
                      <select
                        value={m.role}
                        onChange={(e) => handleRole(m, e.target.value)}
                        className={selectClass}
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemove(m)}
                        className="font-mono text-xs text-dim hover:text-magenta"
                      >
                        Xóa
                      </button>
                    </>
                  ) : (
                    <span className="border border-line px-2 py-0.5 font-mono text-[11px] text-ink">
                      {label(m.role)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default Members;