import { useEffect, useState } from "react";
import { CloseIcon } from "./Icons";

function PromptModalInner({
  children,
  title,
  description,
  label,
  placeholder,
  initialValue = "",
  submitText = "Tạo mới",
  onClose,
  onSubmit,
}) {
  const [value, setValue] = useState(initialValue);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !submitting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submitting, onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError("Vui lòng nhập nội dung.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && !submitting && onClose()}
    >
      <div className="chamfer-lg w-full max-w-md bg-neon/40 p-px shadow-glow">
        <form onSubmit={handleSubmit} className="chamfer-lg bg-elevated p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-neon">
                // Khởi tạo
              </p>
              <h2 className="mt-1 text-lg font-semibold text-ink">{title}</h2>
              {description && <p className="mt-1 text-sm text-dim">{description}</p>}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="p-1 text-dim transition-colors hover:text-neon disabled:opacity-40"
              aria-label="Đóng"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 space-y-1.5">
            {label && (
              <label htmlFor="prompt-modal-input" className="block text-sm text-dim">
                {label}
              </label>
            )}
            <input
              id="prompt-modal-input"
              autoFocus
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={placeholder}
              className="w-full border border-line bg-void px-3 py-2.5 text-sm text-ink placeholder:text-dim/50 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
            />
          </div>

          {children}
          {error && <p className="mt-3 font-mono text-xs text-magenta">{error}</p>}

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="border border-line px-4 py-2 text-sm text-dim transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-40"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="chamfer bg-neon px-5 py-2 text-sm font-bold text-void transition-colors hover:bg-white disabled:opacity-50"
            >
              {submitting ? "Đang xử lý..." : submitText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PromptModal({ open, ...props }) {
  if (!open) return null;
  return <PromptModalInner {...props} />;
}

function ConfirmModalInner({
  title,
  message,
  confirmText = "Xác nhận xóa",
  danger = true,
  onClose,
  onConfirm,
}) {
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !submitting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submitting, onClose]);

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && !submitting && onClose()}
    >
      <div
        className={`chamfer-lg w-full max-w-md p-px ${
          danger ? "bg-magenta/50" : "bg-neon/40"
        }`}
      >
        <div className="chamfer-lg bg-elevated p-6">
          <p
            className={`font-mono text-[11px] uppercase tracking-widest ${
              danger ? "text-magenta" : "text-neon"
            }`}
          >
            // Xác nhận thao tác
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ink">{title}</h2>
          {message && <p className="mt-2 text-sm leading-relaxed text-dim">{message}</p>}

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="border border-line px-4 py-2 text-sm text-dim transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-40"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className={`chamfer px-5 py-2 text-sm font-bold text-void transition-colors disabled:opacity-50 ${
                danger ? "bg-magenta hover:bg-white" : "bg-neon hover:bg-white"
              }`}
            >
              {submitting ? "Đang xử lý..." : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConfirmModal({ open, ...props }) {
  if (!open) return null;
  return <ConfirmModalInner {...props} />;
}
