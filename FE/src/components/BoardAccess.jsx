import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getBoard, getMembers, getBoardAccess, grantBoardAccess, setBoardVisibility, deleteBoard,
} from "../api";

const labels = { viewer: "Chỉ xem", member: "Thành viên", admin: "Admin bảng" };
const field = "border border-line bg-void px-2 py-2 text-sm text-ink disabled:opacity-60";

export default function BoardAccess({ board, onRefresh }) {
  const dialog = useRef(null);
  const navigate = useNavigate();
  const [people, setPeople] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const privateBoard = board.visibility === "private";
  const title = privateBoard ? "Riêng tư" : "Toàn Workspace";

  if (board.role !== "admin") return <span className="text-sm text-dim">{title}</span>;

  async function refresh(action) {
    setBusy(true);
    setError("");
    try {
      if (action) await action();
      const current = await getBoard(board.id);
      const members = await getMembers(board.id);
      if (current.role === "admin") setPeople(await getBoardAccess(board.id));
      else dialog.current?.close();
      onRefresh(current, members);
    } catch (err) {
      if (err.status === 403 || err.status === 404) navigate("/workspaces", { replace: true });
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function changeVisibility() {
    const question = privateBoard
      ? "Cho phép tất cả thành viên Workspace mở bảng này? Quyền đã cấp riêng vẫn được giữ."
      : "Chuyển sang riêng tư? Chỉ bạn, Owner và người được cấp quyền riêng còn truy cập được.";
    if (window.confirm(question)) {
      refresh(() => setBoardVisibility(board.id, privateBoard ? "workspace" : "private"));
    }
  }

  async function remove() {
    if (!window.confirm(`Xóa vĩnh viễn bảng “${board.name}” cùng tất cả cột, thẻ và bình luận?`)) return;
    setBusy(true);
    try {
      await deleteBoard(board.id);
      navigate("/workspaces", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <button className="border border-line px-3 py-1 text-sm text-neon hover:border-neon"
        onClick={() => { setPeople([]); dialog.current.showModal(); refresh(); }}>
        {title} · Quản lý quyền
      </button>
      <dialog ref={dialog} aria-label="Quyền truy cập bảng"
        className="m-auto max-h-[85dvh] w-[min(34rem,94vw)] border border-line bg-panel p-5 text-ink backdrop:bg-black/70">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Quyền truy cập bảng</h2>
          <button className="text-sm text-dim hover:text-ink" onClick={() => dialog.current.close()}>Đóng</button>
        </div>
        <p className="my-3 text-sm text-dim">
          {privateBoard ? "Owner và người được cấp quyền có thể mở bảng này."
            : "Mọi người trong Workspace đều có thể mở bảng. Quyền riêng được ưu tiên."}
        </p>
        <button disabled={busy} className="text-sm text-neon" onClick={changeVisibility}>
          {privateBoard ? "Chia sẻ với toàn Workspace" : "Chuyển sang riêng tư"}
        </button>
        {error && <p role="alert" className="mt-3 text-magenta">{error}</p>}
        <div className="my-4 divide-y divide-line border-y border-line" aria-busy={busy}>
          {people.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div className="min-w-0 break-all">{p.name}{p.is_self ? " (bạn)" : ""}<p className="text-xs text-dim">{p.email}</p></div>
              {p.is_owner ? <span className="text-neon">Owner</span> : (
                <select className={field} disabled={busy} aria-label={`Quyền của ${p.name}`}
                  value={p.grant_role ?? ""}
                  onChange={(e) => {
                    const role = e.target.value || null;
                    if (role === "admin" && !window.confirm("Admin bảng có thể cấp quyền và xóa bảng. Tiếp tục?")) return;
                    if (p.is_self && role !== "admin" && !window.confirm("Bạn có thể mất quyền quản lý hoặc truy cập bảng này. Tiếp tục?")) return;
                    refresh(() => grantBoardAccess(board.id, p.id, role));
                  }}>
                  <option value="">{privateBoard ? "Không có quyền" : `Theo Workspace · ${labels[p.workspace_role]}`}</option>
                  <option value="viewer">Chỉ xem</option>
                  {p.workspace_role !== "viewer" && <option value="member">Thành viên</option>}
                  {p.workspace_role !== "viewer" && <option value="admin">Admin bảng</option>}
                </select>
              )}
            </div>
          ))}
        </div>
        <button disabled={busy} onClick={remove} className="text-sm text-magenta">Xóa bảng</button>
      </dialog>
    </>
  );
}
