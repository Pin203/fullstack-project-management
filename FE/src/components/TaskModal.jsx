import { useEffect, useState } from "react";
import CommentList from "./CommentList";

const fmt = (d) => new Date(d).toLocaleString("vi-VN");

function TaskModal({ card, columns, members, onClose, onEdit, onMove, onAssign, onRemove }) {
  const [title, setTitle] = useState(card.title);
  const [desc, setDesc] = useState(card.description ?? "");
  const [editingDesc, setEditingDesc] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // báo CommentList tải lại hoạt động

  // Esc để đóng
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const saveTitle = async () => {
    const t = title.trim();
    if (!t) return setTitle(card.title);
    if (t !== card.title) {
      await onEdit(card, { title: t });
      setRefreshKey((k) => k + 1); // lấy dòng "đã đổi tên"
    }
  };

  const saveDesc = async () => {
    setEditingDesc(false);
    if (desc !== (card.description ?? "")) await onEdit(card, { description: desc });
  };

  const changeStatus = async (value) => {
    await onMove(card, value);
    setRefreshKey((k) => k + 1); // lấy dòng "đã chuyển thẻ"
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-5xl overflow-hidden rounded-xl border border-dim/40 bg-[#1c1d22] text-white">
        {/* Đầu: tiêu đề + đóng */}
        <div className="flex items-start justify-between gap-4 border-b border-dim/40 px-6 py-4">
          <div className="min-w-0 flex-1">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
              className="w-full rounded bg-transparent px-1 text-2xl font-semibold outline-none focus:ring-1 focus:ring-neon"
            />
            <span className="mt-2 inline-block rounded-full border border-dim/40 px-3 py-0.5 font-mono text-xs">
              {card.status}
            </span>
          </div>
          <button onClick={onClose} className="font-mono text-dim hover:text-neon" title="Đóng (Esc)">
            ✕
          </button>
        </div>

        <div className="grid md:grid-cols-[1fr_280px]">
          {/* Trái: mô tả + bình luận */}
          <div className="p-6">
            <div className="rounded-lg border border-dim/40">
              <div className="flex items-center justify-between border-b border-dim/40 bg-white/5 px-4 py-2 text-sm">
                <span>
                  <b>Mô tả</b>
                  {card.created_at && (
                    <span className="ml-2 font-mono text-xs text-dim">
                      tạo lúc {fmt(card.created_at)}
                    </span>
                  )}
                </span>
                {!editingDesc && (
                  <button
                    onClick={() => setEditingDesc(true)}
                    className="font-mono text-xs text-dim hover:text-neon"
                  >
                    Sửa
                  </button>
                )}
              </div>
              <div className="p-4 text-sm">
                {editingDesc ? (
                  <>
                    <textarea
                      autoFocus
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      rows={5}
                      placeholder="Thêm mô tả chi tiết hơn..."
                      className="w-full resize-none rounded border border-dim/40 bg-transparent p-3 outline-none focus:border-neon"
                    />
                    <div className="mt-2 flex items-center gap-3 font-mono text-xs">
                      <button onClick={saveDesc} className="text-neon hover:underline">
                        Lưu
                      </button>
                      <button
                        onClick={() => {
                          setDesc(card.description ?? "");
                          setEditingDesc(false);
                        }}
                        className="text-dim hover:underline"
                      >
                        Hủy
                      </button>
                    </div>
                  </>
                ) : card.description ? (
                  <p className="whitespace-pre-wrap">{card.description}</p>
                ) : (
                  <p className="italic text-dim">Chưa có mô tả.</p>
                )}
              </div>
            </div>

            <CommentList taskId={card.id} refreshKey={refreshKey} />
          </div>

          {/* Phải: sidebar */}
          <aside className="space-y-5 border-t border-dim/40 p-6 text-sm md:border-t-0 md:border-l">
            <div>
              <p className="mb-1 font-mono text-xs text-dim">Trạng thái</p>
              <select
                value={card.status}
                onChange={(e) => changeStatus(e.target.value)}
                className="w-full rounded border border-dim/40 bg-transparent px-2 py-1 font-mono outline-none focus:border-neon"
              >
                {columns.map((c) => (
                  <option key={c} value={c} className="bg-[#1c1d22]">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-1 font-mono text-xs text-dim">Người được giao</p>
              <select
                value={card.assignee_id ?? ""}
                onChange={(e) => onAssign(card, e.target.value)}
                className="w-full rounded border border-dim/40 bg-transparent px-2 py-1 font-mono outline-none focus:border-neon"
              >
                <option value="" className="bg-[#1c1d22]">
                  Chưa giao
                </option>
                {members.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#1c1d22]">
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-1 font-mono text-xs text-dim">Ngày tạo</p>
              <p>{card.created_at ? fmt(card.created_at) : "-"}</p>
            </div>

            <button
              onClick={() => onRemove(card)}
              className="font-mono text-xs text-dim hover:text-red-400"
            >
              Xóa thẻ này
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default TaskModal;