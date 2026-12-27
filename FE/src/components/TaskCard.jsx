import Deadline from "./Deadline";
import Labels from "./Labels";
import { useEffect, useRef, useState } from "react";
import { Draggable } from "@hello-pangea/dnd";
import { ArrowRightIcon, EditIcon, MoreIcon, TrashIcon } from "./Icons";

function TaskCard({ today, done, card, index, readOnly, onOpen, onMoveNext, onRemove }) {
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
    <Draggable draggableId={card.id} index={index} isDragDisabled={readOnly}>
      {(provided, snapshot) => (
        <li
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`group relative flex items-start justify-between gap-2 border bg-void/90 p-3 text-sm transition-colors ${
            snapshot.isDragging
              ? "border-neon bg-elevated shadow-glow"
              : "border-line hover:border-neon/50"
          }`}
        >
          <button
            type="button"
            onClick={() => onOpen(card)}
            className="min-w-0 flex-1 text-left focus:outline-none"
          >
            <span className="block break-words font-medium leading-snug text-ink transition-colors group-hover:text-white">
              <Labels selected={card.labels} />
              {card.title}
            </span>
            {card.startDate && <span className="mt-2 block text-xs text-dim">Bắt đầu · {card.startDate.split("-").reverse().join("/")}</span>}
            <Deadline date={card.dueDate} today={today} done={done} />
            {card.assignee_name && (
              <span className="mt-2 inline-flex items-center gap-1.5 border border-line bg-panel px-2 py-0.5 font-mono text-[11px] text-neon">
                @{card.assignee_name}
              </span>
            )}
          </button>

          {!readOnly && (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                title="Tùy chọn"
                aria-label="Tùy chọn thẻ"
                onClick={() => setMenuOpen((v) => !v)}
                className={`p-1 text-dim transition-opacity hover:text-neon ${
                  menuOpen ? "opacity-100 text-neon" : "opacity-65 md:opacity-0 md:group-hover:opacity-100"
                }`}
              >
                <MoreIcon className="h-4 w-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full z-20 mt-1 w-48 border border-line bg-elevated py-1 font-mono text-xs shadow-glow">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpen(card);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-ink transition-colors hover:bg-neon/10 hover:text-neon"
                  >
                    <EditIcon className="h-3.5 w-3.5" />
                    <span>Mở chi tiết</span>
                  </button>

                  {onMoveNext && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onMoveNext(card);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-ink transition-colors hover:bg-neon/10 hover:text-neon"
                    >
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                      <span>Chuyển sang cột kế</span>
                    </button>
                  )}

                  <div className="my-1 border-t border-line" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRemove(card);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-magenta transition-colors hover:bg-magenta/10"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                    <span>Xóa thẻ</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </li>
      )}
    </Draggable>
  );
}

export default TaskCard;
