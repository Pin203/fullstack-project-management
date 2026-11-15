import { NavLink } from "react-router-dom";

const item = "flex items-center gap-3 px-3 py-2 text-sm transition-colors";

function Sidebar({ workspaces, onCreateWorkspace }) {
  return (
    <aside className="hidden space-y-6 md:sticky md:top-20 md:flex md:flex-col md:self-start">
      <nav className="space-y-1">
        <NavLink
          to="/workspaces"
          end
          className={({ isActive }) =>
            `${item} ${
              isActive
                ? "border-l-2 border-neon bg-neon/10 font-semibold text-neon"
                : "text-dim hover:bg-panel hover:text-ink"
            }`
          }
        >
          <span>📋</span> Bảng
        </NavLink>
        <a href="#" className={`${item} text-dim hover:bg-panel hover:text-ink`}>
          <span>📄</span> Mẫu
        </a>
        <a href="#" className={`${item} text-dim hover:bg-panel hover:text-ink`}>
          <span>🏠</span> Trang chủ
        </a>
      </nav>

      <div>
        <div className="flex items-center justify-between px-3">
          <p className="font-mono text-xs uppercase tracking-wider text-dim">
            Các Không gian làm việc:
          </p>
          <button
            type="button"
            onClick={onCreateWorkspace}
            className="font-mono text-xs text-neon hover:underline"
            title="Tạo workspace mới"
          >
            + Thêm
          </button>
        </div>
        <nav className="mt-2 space-y-1">
          {workspaces.map((ws) => (
            <a
              key={ws.id}
              href={`#ws-${ws.id}`}
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-ink transition-colors hover:bg-panel hover:text-neon focus-visible:outline-2 focus-visible:outline-neon"
            >
              <span className="chamfer flex h-6 w-6 shrink-0 items-center justify-center bg-neon/15 font-mono text-xs text-neon">
                {ws.name.charAt(0).toUpperCase()}
              </span>
              <span className="truncate">{ws.name}</span>
            </a>
          ))}
        </nav>
      </div>
    </aside>
  );
}

export default Sidebar;