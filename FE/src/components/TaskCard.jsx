import { Draggable } from "@hello-pangea/dnd";
import { useEffect, useRef, useState } from "react";
function TaskCard({ card, index, onOpen, onMoveNext, onRemove }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

 useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <Draggable draggableId={card.id} index={index}>
      {(provided, snapshot) => (
        <li
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`group flex items-center justify-between gap-2 rounded border px-3 py-2 text-sm ${
            snapshot.isDragging ? "border-neon" : "border-dim/40"
          }`}
        >
          <span className="flex-1 cursor-pointer" onClick={() => onOpen(card)}>
            {card.title}
            {card.assignee_name && (
              <span className="ml-2 font-mono text-xs text-dim">@{card.assignee_name}</span>
            )}
          </span>
          
          
            <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              title="Tùy chọn"
              onClick={() => setMenuOpen((v) => !v)}
              className={`rounded px-1.5 py-0.5 text-dim transition-opacity hover:text-neon ${
                menuOpen ? "opacity-100" : "opacity-60 md:opacity-0 md:group-hover:opacity-100"
              }`}
            >
              ✎
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded border border-dim/40 bg-[#1c1d22] py-1 font-mono text-xs shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpen(card);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-white hover:bg-white/10"
                >
                  Mở chi tiết
                </button>

                {card.status !== "done" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onMoveNext(card);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-white hover:bg-white/10"
                  >
                    Chuyển sang cột kế →
                  </button>
                )}

                <div className="my-1 border-t border-dim/40" />

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onRemove(card);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-red-400 hover:bg-red-500/10"
                >
                  Xóa thẻ
                </button>
              </div>
            )}
          </div>
        </li>
      )}
    </Draggable>
  );
}

export default TaskCard;