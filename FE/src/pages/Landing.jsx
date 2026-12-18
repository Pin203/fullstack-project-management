import { Link, Navigate } from "react-router-dom";
import Footer from "../components/Footer";
import { ArrowRightIcon, LayersIcon, MessageIcon, ShieldIcon } from "../components/Icons";
import { isTokenValid } from "../utils/auth";

const previewColumns = [
  {
    title: "Todo",
    dot: "bg-neon",
    cards: [
      { title: "Thiết kế giao diện dashboard", tag: "UI/UX", owner: "Minh" },
      { title: "Chuẩn hóa phân quyền API", tag: "Backend", owner: "An" },
    ],
  },
  {
    title: "Doing",
    dot: "bg-magenta",
    cards: [
      {
        title: "Kéo thả thẻ giữa các cột",
        tag: "Ưu tiên",
        owner: "Linh",
        highlight: true,
        progress: "2/3",
      },
    ],
  },
  {
    title: "Done",
    dot: "bg-emerald",
    cards: [
      { title: "Đăng nhập Google OAuth", tag: "Auth", owner: "Huy" },
      { title: "Thiết lập database dự án", tag: "Infra", owner: "Minh" },
    ],
  },
];

const features = [
  {
    code: "01",
    icon: LayersIcon,
    accent: "text-neon border-neon/30 bg-neon/10",
    title: "Workspace, Project, Board",
    text: "Tổ chức công việc theo cấu trúc nhiều tầng rõ ràng: từ nhóm làm việc, dự án cho tới từng bảng Kanban.",
  },
  {
    code: "02",
    icon: ShieldIcon,
    accent: "text-magenta border-magenta/30 bg-magenta/10",
    title: "Phân quyền theo vai trò",
    text: "Quản lí, Thành viên và Chỉ xem thấy đúng quyền hạn của mình, tránh thao tác nhầm khi làm việc đông người.",
  },
  {
    code: "03",
    icon: MessageIcon,
    accent: "text-amber border-amber/30 bg-amber/10",
    title: "Trao đổi ngay trên từng thẻ",
    text: "Giao người phụ trách, cập nhật mô tả, theo dõi lịch sử chuyển cột và bình luận tập trung tại một chỗ.",
  },
];

const steps = [
  {
    step: "BƯỚC 01",
    title: "Khởi tạo Workspace",
    desc: "Tạo không gian riêng cho team và mời thành viên bằng email với vai trò phù hợp.",
  },
  {
    step: "BƯỚC 02",
    title: "Chia bảng & tạo thẻ việc",
    desc: "Tách đầu việc theo từng bảng, gắn người phụ trách và mô tả chi tiết.",
  },
  {
    step: "BƯỚC 03",
    title: "Kéo thả & theo dõi tiến độ",
    desc: "Cập nhật trạng thái Todo → Doing → Test → Done theo thời gian thực.",
  },
];

function Landing() {
  if (isTokenValid()) {
    return <Navigate to="/workspaces" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header công khai */}
      <header className="sticky top-0 z-40 border-b border-line bg-void/80 backdrop-blur-md">
        <div className="relative mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <span
            className="absolute -bottom-px left-4 h-px w-28 bg-neon shadow-glow-sm sm:left-6"
            aria-hidden="true"
          />
          <Link
            to="/"
            className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon"
          >
            <img src="/image/capribr.png" alt="Cap" className="h-9 w-9 object-cover" />
            <span className="text-[15px] font-semibold uppercase tracking-[0.2em] text-ink">
              Cap
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="px-3 py-1.5 text-sm font-medium text-dim transition-colors hover:text-neon focus-visible:text-neon focus-visible:outline-none"
            >
              Đăng nhập
            </Link>
            <Link
              to="/register"
              className="chamfer bg-neon px-4 py-1.5 text-sm font-bold text-void transition-colors hover:bg-white focus-visible:bg-white focus-visible:outline-none"
            >
              Đăng ký
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero section */}
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div>
            <div className="inline-flex items-center gap-2 border border-neon/30 bg-neon/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-neon">
              <span className="h-1.5 w-1.5 bg-neon shadow-glow-sm" />
              Kanban Tactical Workspace
            </div>

            <h1 className="mt-5 text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl">
              Quản lý công việc nhóm{" "}
              <span className="text-neon">trực quan</span> trên một bảng duy nhất.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-dim">
              Tạo workspace, chia dự án thành các bảng, kéo thả thẻ từ Todo sang Done, phân quyền chặt chẽ và trao đổi trực tiếp trên từng đầu việc.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="chamfer inline-flex items-center gap-2 bg-neon px-6 py-3 text-sm font-bold text-void shadow-glow-sm transition-colors hover:bg-white focus-visible:bg-white focus-visible:outline-none"
              >
                <span>Bắt đầu miễn phí</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="border border-line bg-panel px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-neon/60 hover:text-neon focus-visible:outline-none"
              >
                Đã có tài khoản? Đăng nhập
              </Link>
            </div>

            <div className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
              <div>
                <p className="font-mono text-lg font-bold text-ink">4 Cột</p>
                <p className="mt-0.5 text-xs text-dim">Todo → Done</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-neon">3 Vai trò</p>
                <p className="mt-0.5 text-xs text-dim">Admin, Member, Viewer</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-ink">Google</p>
                <p className="mt-0.5 text-xs text-dim">Đăng nhập 1 chạm</p>
              </div>
            </div>
          </div>

          {/* Bảng Kanban minh họa */}
          <div className="chamfer-lg bg-neon/25 p-px shadow-glow" aria-hidden="true">
            <div className="chamfer-lg bg-panel p-4 sm:p-5">
              {/* Thanh tiêu đề cửa sổ */}
              <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-magenta/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald/80" />
                  <span className="ml-2 font-mono text-xs text-dim">
                    board / sprint-release-04
                  </span>
                </div>
                <span className="border border-neon/40 bg-neon/10 px-2 py-0.5 font-mono text-[10px] text-neon">
                  LIVE PREVIEW
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {previewColumns.map((col) => (
                  <div
                    key={col.title}
                    className="border border-line bg-void/70 p-2.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                        <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                        {col.title}
                      </span>
                      <span className="font-mono text-[10px] text-dim">
                        {col.cards.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {col.cards.map((card) => (
                        <div
                          key={card.title}
                          className={`border p-2.5 ${
                            card.highlight
                              ? "border-neon/60 bg-panel shadow-glow-sm"
                              : "border-line bg-panel/70"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase text-neon">
                              {card.tag}
                            </span>
                            {card.progress && (
                              <span className="font-mono text-[10px] text-dim">
                                {card.progress}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs font-medium leading-snug text-ink">
                            {card.title}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="font-mono text-[10px] text-dim">
                              @{card.owner}
                            </span>
                            <span className="chamfer flex h-5 w-5 items-center justify-center bg-neon/15 font-mono text-[10px] text-neon">
                              {card.owner.charAt(0)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Tính năng chính */}
        <section id="features" className="border-t border-line bg-panel/30">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-neon">
                  // Kiến trúc cốt lõi
                </p>
                <h2 className="mt-1 text-2xl font-bold">Mọi thứ bạn cần để điều phối nhóm</h2>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {features.map((f) => {
                const FeatureIcon = f.icon;
                return (
                  <div
                    key={f.code}
                    className="group border border-line bg-panel p-6 transition-colors hover:border-neon/50"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`chamfer flex h-10 w-10 items-center justify-center border ${f.accent}`}
                      >
                        <FeatureIcon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs text-dim group-hover:text-neon">
                        {f.code}
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold text-ink">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-dim">{f.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quy trình 3 bước */}
        <section id="workflow" className="border-t border-line">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
            <p className="font-mono text-xs uppercase tracking-widest text-magenta">
              // Bắt đầu trong 1 phút
            </p>
            <h2 className="mt-1 text-2xl font-bold">Quy trình làm việc tinh gọn</h2>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.step} className="border-l-2 border-neon/40 bg-panel/40 p-5">
                  <p className="font-mono text-xs font-semibold text-neon">{s.step}</p>
                  <h3 className="mt-2 text-base font-semibold text-ink">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-dim">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Landing;
