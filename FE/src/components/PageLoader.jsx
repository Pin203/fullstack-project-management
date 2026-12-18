function PageLoader({ label = "Đang tải dữ liệu..." }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="flex items-center gap-3 border border-line bg-panel px-5 py-3 font-mono text-xs text-dim">
        <span className="h-2.5 w-2.5 animate-pulse bg-neon shadow-glow-sm" />
        <span>{label}</span>
      </div>
    </div>
  );
}

export default PageLoader;
