import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  changeRole,
  transferOwner,
  getHome,
  getWorkspaceMembers,
  inviteMember,
  removeMember,
} from "../api";
import { ConfirmModal } from "../components/DialogModal";
import { ArrowLeftIcon, LogoutIcon, TrashIcon } from "../components/Icons";
import Avatar from "../components/Avatar";
import { getSavedUser } from "../utils/auth";

const ROLES = [
  { value: "admin", label: "Quản lí", hint: "Quản lý công việc, thành viên và người xem" },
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
  const navigate = useNavigate();
  const [successor, setSuccessor] = useState(null);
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

  const isOwner = ws?.isOwner;
  const allowedRoles = ROLES.filter((r) => isOwner || r.value !== "admin");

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
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemove(m) {
    setError("");
    setNotice("");
    try {
      await removeMember(m.id);
      if (m.user_id === myId) return navigate("/workspaces");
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
            Vai trò của bạn: <strong className="text-ink">{isOwner ? "Chủ sở hữu" : roleLabel(ws.role)}</strong>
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
              {allowedRoles.map((r) => (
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
            {allowedRoles.map((r) => (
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
                  <Avatar name={m.name} className="h-9 w-9 text-sm" userId={m.has_avatar ? m.user_id : null} />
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

                <div className="flex flex-wrap items-center gap-2">
                  {isOwner && !isMe && m.role === "admin" && (
                    <button className="text-xs text-neon" onClick={() => setSuccessor(m)}>Chuyển quyền sở hữu</button>
                  )}
                  {isAdmin && !m.is_owner && (isOwner || isMe || m.role !== "admin") ? (
                    <>
                      <select
                        value={m.role}
                        onChange={(e) => handleRole(m, e.target.value)}
                        className={selectClass}
                      >
                        {isMe && <option value="admin">Quản lí</option>}
                        {allowedRoles.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      {!isMe && (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(m)}
                          className="inline-flex items-center gap-1 font-mono text-xs text-dim transition-colors hover:text-magenta"
                          title={`Xóa ${m.name}`}
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                          <span>Xóa</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="border border-line bg-void px-2.5 py-0.5 font-mono text-[11px] text-ink">
                      {m.is_owner ? "Chủ sở hữu" : roleLabel(m.role)}
                    </span>
                  )}
                  {isMe && !m.is_owner && (
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(m)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-magenta/30 bg-magenta/10 px-3 text-xs font-semibold text-rose-300 transition-colors hover:border-magenta/70 hover:bg-magenta/20 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta"
                    >
                      <LogoutIcon className="size-4" />
                      Rời workspace
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <ConfirmModal
        open={Boolean(successor)}
        title="Chuyển quyền sở hữu"
        message={`Chuyển workspace cho ${successor?.name} (${successor?.email})? Bạn sẽ thành Admin và các lời mời Admin đang chờ sẽ bị hủy.`}
        confirmText="Xác nhận chuyển"
        onClose={() => setSuccessor(null)}
        onConfirm={async () => {
          try {
            await transferOwner(successor.id);
            setRole("member");
            reload();
          } catch (err) {
            setError(err.message);
          }
        }}
      />
      <ConfirmModal
        open={Boolean(confirmTarget)}
        title={confirmTarget?.user_id === myId ? "Rời workspace" : "Xóa thành viên khỏi workspace"}
        message={
          confirmTarget
            ? `Bạn có chắc muốn xóa "${confirmTarget.name}" (${confirmTarget.email}) khỏi workspace này?`
            : ""
        }
        confirmText={confirmTarget?.user_id === myId ? "Rời workspace" : "Xóa thành viên"}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => handleRemove(confirmTarget)}
      />
    </div>
  );
}

export default Members;
