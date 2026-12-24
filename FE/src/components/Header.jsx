import Inbox from "./Inbox";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SearchBox from "./SearchBox";
import { LogoutIcon } from "./Icons";
import { clearAuth, getSavedUser } from "../utils/auth";

function Header() {
  const [user] = useState(getSavedUser);
  const navigate = useNavigate();

  function handleLogout() {
    clearAuth();
    navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/85 backdrop-blur-md">
      <div className="relative mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Vạch neon nằm trên đường viền, ngay dưới logo */}
        <span
          className="absolute -bottom-px left-4 h-px w-28 bg-neon shadow-glow-sm sm:left-6"
          aria-hidden="true"
        />

        {/* Bên trái: logo */}
        <Link
          to="/workspaces"
          className="flex shrink-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon"
        >
          <span
            className="flex h-9 w-9 items-center justify-center overflow-hidden"
            aria-hidden="true"
          >
            <img src="/image/capribr.png" alt="" className="h-full w-full object-cover" />
          </span>
          <span className="hidden text-[15px] font-semibold uppercase tracking-[0.2em] text-ink sm:inline">
            Cap
          </span>
        </Link>

        {/* Giữa: ô tìm bảng */}
        {user && (
          <div className="min-w-0 max-w-xl flex-1">
            <SearchBox />
          </div>
        )}
        {user && (
          <div>
            <Inbox />
          </div>
        )}

        {/* Bên phải: avatar, tên, nút đăng xuất */}
        {user && (
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex items-center gap-2.5 border border-line bg-panel/70 px-2.5 py-1">
              <span className="chamfer flex h-7 w-7 items-center justify-center bg-neon/15 font-mono text-xs font-semibold text-neon">
                {user.name?.charAt(0).toUpperCase() || "?"}
              </span>
              <span className="hidden max-w-36 truncate font-mono text-xs text-ink md:block">
                {user.name}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              className="chamfer inline-flex items-center gap-1.5 bg-magenta/15 px-3 py-1.5 text-sm font-semibold text-magenta transition-colors hover:bg-magenta hover:text-void focus-visible:bg-magenta focus-visible:text-void focus-visible:outline-none sm:px-3.5"
            >
              <LogoutIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;
