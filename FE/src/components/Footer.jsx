import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="w-full bg-[#070b0e] text-cyan-400">
      {/* 1. Viền SVG góc cạnh nhọn màu vàng nối giữa Body và Footer */}
      <div className="w-full overflow-hidden bg-[#e8ed00] leading-none">
        <svg
          viewBox="0 0 1200 30"
          className="h-8 w-full fill-current text-[#070b0e]"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Vẽ các nét răng cưa vát góc Cyberpunk */}
          <polygon points="0,30 0,10 120,10 140,30 350,30 365,5 500,5 515,30 800,30 820,10 1200,10 1200,30" />
        </svg>
      </div>

      {/* 2. Nội dung Footer */}
      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Hàng 1: Thương hiệu & Badge công nghệ */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cyan-900/40 pb-6">
          <div className="flex items-center gap-3">
            <img src="/image/capribr.png" alt="Cap" className="h-8 w-8 object-cover" />
            <span className="text-sm font-bold tracking-widest text-white">
              CAP WORKSPACE
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs tracking-wider text-cyan-300/80">
            <span className="border border-cyan-900/60 bg-cyan-950/30 px-2.5 py-1">
              KANBAN BOARD
            </span>
            <span className="border border-cyan-900/60 bg-cyan-950/30 px-2.5 py-1">
              ROLE ACCESS
            </span>
            <span className="border border-cyan-900/60 bg-cyan-950/30 px-2.5 py-1">
              TEAM SYNC
            </span>
          </div>
        </div>

        {/* Hàng 2: Links */}
        <div className="flex flex-wrap gap-6 border-b border-cyan-900/40 py-6 text-sm font-semibold">
          <a href="#features" className="transition hover:text-white">
            Tính năng
          </a>
          <a href="#workflow" className="transition hover:text-white">
            Quy trình làm việc
          </a>
          <Link to="/login" className="transition hover:text-white">
            Đăng nhập
          </Link>
          <Link to="/register" className="text-[#e8ed00] transition hover:text-white">
            Đăng ký miễn phí
          </Link>
        </div>

        {/* Hàng 3: Copyright */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 text-xs text-gray-400">
          <p>© 2026 Cap Workspace. Quản lý công việc nhóm trực quan.</p>
          <p className="font-mono text-cyan-400/80">SYSTEM // ONLINE</p>
        </div>
      </div>
    </footer>
  );
}
