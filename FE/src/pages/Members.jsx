import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  changeRole,
  getHome,
  getWorkspaceMembers,
  inviteMember,
  removeMember,
} from "../api";
import { ConfirmModal } from "../components/DialogModal";
import { ArrowLeftIcon, TrashIcon } from "../components/Icons";
import { getSavedUser } from "../utils/auth";

const ROLES = [
  { value: "admin", label: "Quản lí", hint: "Làm mọi việc và quản lý thành viên" },
  { value: "member", label: "Thành viên", hint: "Tạo, sửa, kéo thẻ, giao việc, bình luận" },
  { value: "viewer", label: "Chỉ xem", hint: "Chỉ xem, không sửa được gì" },
];

const roleLabel = (v) => ROLES.find((r) => r.value === v)?.label ?? v;

const selectClass =
  "border border-line bg-void px-2.5 py-1.5 font-mono text-xs text-ink focus:border-neon focus:outline-none";

function Members() {
  const { id } = useParams();
  const [ws, setWs] = useState(undefined);
  const [members, setMembers] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [inviting, setInviting] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [tick, setTick] = useState(0);
  const myId = getSavedUser()?.id;

  useEffect(() => {
    let alive = true;
    Promise.all([getHome(), getWorkspaceMembers(id)])
      .then(([home, list]) => {
        if (!alive) return;
        setError("");
        setWs(home.find((w) => String(w.id) === String(id)) ?? null);
        setMembers(list);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id, tick]);

  const reload = () => {
    setError("");
    setTick((t) => t + 1);
  };
  const isAdmin = ws?.role === "admin";

  async function handleInvite(e) {
    e.preventDefault();
    if (inviting) return;
    setError("");
    setNotice("");
    setInviting(true);
    try {
      const r = await inviteMember(email.trim(), id, role);
      setNotice(r.message || "Đã gửi lời mời thành công.");
      setEmail("");
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setInviting(false);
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
    reload();
  }

  async function handleRemove(m) {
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
    <div className="mx-auto max-w-3xl">
      <Link
        to="/workspaces"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-neon hover:underline"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        <span>Quay lại workspaces</span>
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-neon">
            // Quản lý truy cập
          </p>
          <h1 className="mt-1 text-2xl font-semibold">
            Thành viên{ws ? ` · ${ws.name}` : ""}
          </h1>
        </div>
        {ws && (
          <span className="border border-line bg-panel px-3 py-1 font-mono text-xs text-dim">
            Vai trò của bạn: <strong className="text-ink">{roleLabel(ws.role)}</strong>
          </span>
        )}
      </div>

      {error && (
        <p className="mt-4 border border-magenta/40 bg-magenta/10 px-3 py-2 font-mono text-xs text-magenta">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-4 border border-neon/40 bg-neon/10 px-3 py-2 font-mono text-xs text-neon">
          {notice}
        </p>
      )}

      {/* Mời thành viên (chỉ admin) */}
      {isAdmin && (
        <form
          onSubmit={handleInvite}
          className="mt-6 space-y-4 border border-line bg-panel p-5"
        >
          <p className="font-mono text-xs uppercase tracking-wider text-dim">
            Mời thành viên bằng email
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@email.com"
              className="min-w-0 flex-1 border border-line bg-void px-3 py-2 text-sm text-ink placeholder:text-dim/55 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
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
              disabled={inviting}
              className="chamfer bg-neon px-5 py-2 text-sm font-bold text-void transition-colors hover:bg-white focus-visible:bg-white focus-visible:outline-none disabled:opacity-50"
            >
              {inviting ? "Đang gửi..." : "Mời"}
            </button>
          </div>
          <ul className="grid gap-1.5 border-t border-line pt-3 font-mono text-xs text-dim sm:grid-cols-3">
            {ROLES.map((r) => (
              <li key={r.value}>
                <span className="text-ink">{r.label}:</span> {r.hint}
              </li>
            ))}
          </ul>
        </form>
      )}

      {/* Danh sách thành viên */}
      <div className="mt-8 border border-line bg-panel/60">
        {members === null && !error && (
          <p className="p-5 font-mono text-xs text-dim">Đang tải danh sách thành viên...</p>
        )}
        {ws === null && (
          <p className="p-5 text-sm text-dim">Không tìm thấy workspace này.</p>
        )}

        <ul className="divide-y divide-line">
          {(members ?? []).map((m) => {
            const isMe = m.user_id === myId;
            return (
              <li
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="chamfer flex h-9 w-9 shrink-0 items-center justify-center bg-neon/15 font-mono text-sm font-semibold text-neon">
                    {m.name?.charAt(0).toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {m.name}
                      {isMe && (
                        <span className="ml-2 font-mono text-xs text-neon">(bạn)</span>
                      )}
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
                        onClick={() => setConfirmTarget(m)}
                        className="inline-flex items-center gap-1 font-mono text-xs text-dim transition-colors hover:text-magenta"
                        title={`Xóa ${m.name}`}
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        <span>Xóa</span>
                      </button>
                    </>
                  ) : (
                    <span className="border border-line bg-void px-2.5 py-0.5 font-mono text-[11px] text-ink">
                      {roleLabel(m.role)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="Xóa thành viên khỏi workspace"
        message={
          confirmTarget
            ? `Bạn có chắc muốn xóa "${confirmTarget.name}" (${confirmTarget.email}) khỏi workspace này?`
            : ""
        }
        confirmText="Xóa thành viên"
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => handleRemove(confirmTarget)}
      />
    </div>
  );
}

export default Members;
