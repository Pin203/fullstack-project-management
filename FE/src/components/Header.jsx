import { useState } from "react";
import SearchBox from "./SearchBox";
// Lấy thông tin người dùng đã lưu lúc đăng nhập.
function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

function Header() {
  const [user] = useState(getSavedUser);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/"; // tải lại trang, quay về màn hình đăng nhập
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-void/80 backdrop-blur-md">
      <div className="relative mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Vạch neon nằm trên đường viền, ngay dưới logo */}
        <span
          className="absolute -bottom-px left-4 h-px w-28 bg-neon sm:left-6"
          aria-hidden="true"
        />

        {/* Bên trái: logo */}
        <a
          href="/"
          className="flex shrink-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon"
        >
          <span
            className="flex h-10 w-10 items-center justify-center overflow-hidden"
            aria-hidden="true"
          >
            <img
              src="/image/capribr.png"
              alt=""
              className="h-full w-full object-cover"
            />
          </span>
          <span className="hidden text-[15px] font-semibold uppercase tracking-[0.2em] text-ink sm:inline">
            Cap
          </span>
        </a>

        {/* Giữa: ô tìm bảng (giống thanh tìm kiếm của Trello), hiện ở mọi trang */}
        {user && (
          <div className="min-w-0 max-w-xl flex-1">
            < SearchBox  />
          </div>
        )}

        {/* Bên phải: avatar, tên, nút đăng xuất (chỉ hiện khi đã đăng nhập) */}
        {user && (
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span className="chamfer flex h-8 w-8 items-center justify-center bg-neon/15 font-mono text-sm font-medium text-neon">
                {user.name?.charAt(0).toUpperCase()}
              </span>
              <span className="hidden font-mono text-[13px] text-ink md:block">
                {user.name}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="chamfer bg-magenta/15 px-3 py-1.5 text-sm font-semibold text-magenta transition-colors hover:bg-magenta hover:text-void focus-visible:bg-magenta focus-visible:text-void focus-visible:outline-none sm:px-3.5"
            >
              Đăng xuất
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;