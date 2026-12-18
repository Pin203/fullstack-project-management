import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DragDropContext } from "@hello-pangea/dnd";
import {
  createTask,
  deleteTask,
  getBoard,
  getMembers,
  getTasks,
  reorderTasks,
  updateTask,
} from "../api";
import Column from "../components/Column";
import { ConfirmModal } from "../components/DialogModal";
import { ArrowLeftIcon } from "../components/Icons";
import TaskModal from "../components/TaskModal";

// Giữ nguyên giá trị status để khớp 100% với database backend
const COLUMNS = ["todo", "doing", "test", "done"];
const NEXT = { todo: "doing", doing: "test", test: "done" };

const COLUMN_META = {
  todo: { label: "Cần làm", dot: "bg-neon", border: "border-t-neon" },
  doing: { label: "Đang làm", dot: "bg-magenta", border: "border-t-magenta" },
  test: { label: "Kiểm tra", dot: "bg-amber", border: "border-t-amber" },
  done: { label: "Hoàn thành", dot: "bg-emerald", border: "border-t-emerald" },
};

function groupTasks(tasks) {
  return COLUMNS.map((status) => ({
    id: status,
    title: COLUMN_META[status].label,
    meta: COLUMN_META[status],
    cards: tasks
      .filter((t) => t.status === status)
      .sort((a, b) => a.position - b.position),
  }));
}

function BoardContent({ id }) {
  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState(() => groupTasks([]));
  const [members, setMembers] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [confirmCard, setConfirmCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const openCard = useMemo(
    () => lists.flatMap((l) => l.cards).find((c) => c.id === openId) ?? null,
    [lists, openId]
  );

  const canEdit = board?.role === "admin" || board?.role === "member";
  const readOnly = !canEdit;

  const progress = useMemo(() => {
    const total = lists.reduce((s, l) => s + l.cards.length, 0);
    const done = lists.find((l) => l.id === "done")?.cards.length ?? 0;
    const percent = total ? Math.round((done / total) * 100) : 0;
    return { total, done, percent };
  }, [lists]);

  useEffect(() => {
    let alive = true;

    Promise.all([getBoard(id), getTasks(id), getMembers(id)])
      .then(([b, tasks, m]) => {
        if (!alive) return;
        setError("");
        setBoard(b);
        setLists(groupTasks(tasks));
        setMembers(m);
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [id]);

  // Gửi thứ tự các cột bị ảnh hưởng lên BE, lỗi thì hoàn tác (nếu có snapshot)
  const saveOrder = async (nextLists, affectedIds, snapshot) => {
    const items = nextLists
      .filter((l) => affectedIds.includes(l.id))
      .flatMap((l) => l.cards.map((c, i) => ({ id: c.id, status: l.id, position: i })));
    if (items.length === 0) return;
    try {
      await reorderTasks(items);
    } catch (e) {
      if (snapshot) setLists(snapshot);
      setError(e.message);
    }
  };

  const addCard = async (listId, title) => {
    if (readOnly || !title.trim()) return;
    const snapshot = lists;
    const list = lists.find((l) => l.id === listId);
    if (!list) return;

    const card = {
      id: crypto.randomUUID(),
      title: title.trim(),
      status: listId,
      position: list.cards.length,
    };
    setLists((prev) =>
      prev.map((l) => (l.id === listId ? { ...l, cards: [...l.cards, card] } : l))
    );
    try {
      await createTask({
        id: card.id,
        title: card.title,
        boardId: id,
        status: card.status,
        position: card.position,
      });
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  const onDragEnd = async ({ source, destination }) => {
    if (readOnly || !destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const snapshot = lists;
    const next = lists.map((l) => ({ ...l, cards: [...l.cards] }));
    const from = next.find((l) => l.id === source.droppableId);
    const to = next.find((l) => l.id === destination.droppableId);
    if (!from || !to) return;

    const [moved] = from.cards.splice(source.index, 1);
    if (!moved) return;
    to.cards.splice(destination.index, 0, { ...moved, status: to.id });
    setLists(next);

    await saveOrder(next, [from.id, to.id], snapshot);
  };

  const moveTo = async (card, toId) => {
    if (readOnly || card.status === toId) return;
    const snapshot = lists;
    const next = lists.map((l) => ({ ...l, cards: [...l.cards] }));
    const from = next.find((l) => l.id === card.status);
    const to = next.find((l) => l.id === toId);
    if (!from || !to) return;

    from.cards = from.cards.filter((c) => c.id !== card.id);
    to.cards.push({ ...card, status: toId });
    setLists(next);

    await saveOrder(next, [from.id, to.id], snapshot);
  };

  const moveNext = (card) => {
    const toId = NEXT[card.status];
    if (toId) moveTo(card, toId);
  };

  const executeRemoveCard = async (card) => {
    if (readOnly || !card) return;
    const snapshot = lists;
    const next = lists.map((l) =>
      l.id === card.status
        ? { ...l, cards: l.cards.filter((c) => c.id !== card.id) }
        : l
    );
    setLists(next);
    try {
      await deleteTask(card.id);
      if (openId === card.id) setOpenId(null);
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
      return;
    }
    // Cập nhật lại position trên BE; nếu bước này lỗi không hoàn tác thẻ đã xóa
    await saveOrder(next, [card.status], null);
  };

  const editCard = async (card, fields) => {
    if (readOnly) return;
    const snapshot = lists;
    setLists((prev) =>
      prev.map((l) => ({
        ...l,
        cards: l.cards.map((c) => (c.id === card.id ? { ...c, ...fields } : c)),
      }))
    );
    try {
      await updateTask(card.id, fields);
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  const assignCard = async (card, userId) => {
    if (readOnly) return;
    const member = members.find((m) => String(m.id) === String(userId));
    const patch = { assignee_id: userId || null, assignee_name: member?.name ?? null };
    const snapshot = lists;
    setLists((prev) =>
      prev.map((l) => ({
        ...l,
        cards: l.cards.map((c) => (c.id === card.id ? { ...c, ...patch } : c)),
      }))
    );
    try {
      await updateTask(card.id, { assigneeId: userId || null });
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  return (
    <div>
      <Link
        to="/workspaces"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-neon hover:underline"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        <span>Quay lại workspaces</span>
      </Link>

      {/* Thanh tiêu đề bảng */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-ink">
              {board?.name ?? (loading ? "Đang tải bảng..." : "Bảng công việc")}
            </h1>
            {board && readOnly && (
              <span className="border border-amber/40 bg-amber/10 px-2.5 py-0.5 font-mono text-xs text-amber">
                Chỉ xem
              </span>
            )}
          </div>
          {!loading && (
            <div className="mt-2 flex items-center gap-3">
              <div className="h-1.5 w-36 overflow-hidden bg-line">
                <div
                  className={`h-full transition-all ${
                    progress.percent === 100 ? "bg-emerald" : "bg-neon"
                  }`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <span className="font-mono text-xs text-dim">
                {progress.done}/{progress.total} hoàn thành ({progress.percent}%)
              </span>
            </div>
          )}
        </div>

        {/* Avatar các thành viên trong bảng */}
        {members.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-dim">Thành viên:</span>
            <div className="flex -space-x-1.5">
              {members.slice(0, 5).map((m) => (
                <span
                  key={m.id}
                  title={m.name}
                  className="chamfer flex h-7 w-7 items-center justify-center border border-void bg-elevated font-mono text-xs font-semibold text-neon"
                >
                  {m.name?.charAt(0).toUpperCase() || "?"}
                </span>
              ))}
              {members.length > 5 && (
                <span className="flex h-7 items-center justify-center border border-line bg-panel px-2 font-mono text-[11px] text-dim">
                  +{members.length - 5}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-4 border border-magenta/40 bg-magenta/10 px-3 py-2 font-mono text-xs text-magenta">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COLUMNS.map((c) => (
            <div key={c} className="h-64 animate-pulse border border-line bg-panel/60" />
          ))}
        </div>
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="mt-6 flex items-start gap-4 overflow-x-auto pb-32 snap-x snap-mandatory">
            {lists.map((list) => (
              <Column
                key={list.id}
                list={list}
                readOnly={readOnly}
                onAddCard={addCard}
                onOpen={(card) => setOpenId(card.id)}
                onMoveNext={moveNext}
                onRemove={(card) => setConfirmCard(card)}
              />
            ))}
          </div>
        </DragDropContext>
      )}

      {openCard && (
        <TaskModal
          key={openCard.id}
          card={openCard}
          columns={COLUMNS}
          columnMeta={COLUMN_META}
          members={members}
          readOnly={readOnly}
          onClose={() => setOpenId(null)}
          onEdit={editCard}
          onMove={moveTo}
          onAssign={assignCard}
          onRemove={(card) => setConfirmCard(card)}
        />
      )}

      <ConfirmModal
        open={Boolean(confirmCard)}
        title="Xóa thẻ công việc"
        message={
          confirmCard
            ? `Bạn có chắc muốn xóa thẻ "${confirmCard.title}"? Thao tác này không thể hoàn tác.`
            : ""
        }
        confirmText="Xóa thẻ"
        onClose={() => setConfirmCard(null)}
        onConfirm={() => executeRemoveCard(confirmCard)}
      />
    </div>
  );
}

function Board() {
  const { id } = useParams();
  return <BoardContent key={id} id={id} />;
}

export default Board;
