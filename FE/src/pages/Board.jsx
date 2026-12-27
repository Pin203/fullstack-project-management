import BoardAccess from "../components/BoardAccess";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import {
  createTask, getLists, createList, editList, deleteList, reorderLists,
  deleteTask,
  getBoard, watchBoard,
  getMembers,
  getTasks,
  reorderTasks,
  updateTask,
} from "../api";
import { vietnamToday } from "../utils/deadline";
import TaskFilter from "../components/TaskFilter";
import { matchesTask } from "../utils/taskFilter";
import Column from "../components/Column";
import { ConfirmModal, PromptModal } from "../components/DialogModal";
import { ArrowLeftIcon } from "../components/Icons";
import Avatar from "../components/Avatar";
import TaskModal from "../components/TaskModal";
import { useRef } from "react";

const COLORS = [
  { dot: "bg-neon", border: "border-t-neon" },
  { dot: "bg-magenta", border: "border-t-magenta" },
  { dot: "bg-amber", border: "border-t-amber" },
];
const COMPLETE = { dot: "bg-emerald", border: "border-t-emerald" };

function groupTasks(columns, tasks) {
  const groups = new Map(columns.map((col, index) => [col.id, {
    ...col,
    title: col.name,
    meta: { ...(col.is_done ? COMPLETE : COLORS[index % COLORS.length]), label: col.name },
    cards: [],
  }]));
  for (const task of tasks) {
    const list = groups.get(task.list_id);
    if (!list) throw new Error("Cột đã thay đổi. Hãy tải lại bảng.");
    list.cards.push(task);
  }
  return [...groups.values()];
}

function BoardContent({ id }) {
  const [today, setToday] = useState(vietnamToday);
  useEffect(() => {
    const refresh = () => setToday(vietnamToday());
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [savingLists, setSavingLists] = useState(false);
  const [members, setMembers] = useState([]);
  const taskId = useLocation().state?.taskId;
  const [openId, setOpenId] = useState(taskId ?? null);
  const [confirmCard, setConfirmCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState({});
  const filtering = Object.values(filter).some(Boolean);
  const visible = filtering ? lists.map((list) => ({
    ...list,
    cards: list.cards.filter((card) => matchesTask(card, filter, list.is_done, today)),
  })) : lists;

  const openCard = useMemo(
    () => lists.flatMap((l) => l.cards).find((c) => c.id === openId) ?? null,
    [lists, openId]
  );

  const canEdit = board?.role === "admin" || board?.role === "member";
  const readOnly = !canEdit;

  const progress = useMemo(() => {
    const total = lists.reduce((s, l) => s + l.cards.length, 0);
    const done = lists.reduce((n, l) => n + (l.is_done ? l.cards.length : 0), 0);
    const percent = total ? Math.round((done / total) * 100) : 0;
    return { total, done, percent };
  }, [lists]);

  const dragging = useRef(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let alive = true;
    let generation = 0;
    let timer;
    function revoke() {
      if (!alive) return;
      alive = false;
      setBoard(null);
      setLists([]);
      setMembers([]);
      setOpenId(null);
      setDialog(null);
      setConfirmCard(null);
      setLoading(false);
      setError("Bảng không còn khả dụng hoặc bạn đã mất quyền truy cập.");
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(load, 250);
    }
    async function load() {
      if (!alive) return;
      if (dragging.current) return schedule();
      const request = ++generation;
      try {
        const [b, tasks, m, columns] = await Promise.all([
          getBoard(id), getTasks(id), getMembers(id), getLists(id),
        ]);
        if (!alive || request !== generation) return;
        if (dragging.current) return schedule();
        const grouped = groupTasks(columns, tasks);
        setBoard(b);
        setLists(grouped);
        setMembers(m);
        setRevision((n) => n + 1);
      } catch (e) {
        if (!alive || request !== generation) return;
        if (e.status === 403 || e.status === 404) return revoke();
        setError(e.message);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    const stop = watchBoard(id, schedule, revoke);
    return () => {
      alive = false;
      clearTimeout(timer);
      stop();
    };
  }, [id]);

  // Gửi thứ tự các cột bị ảnh hưởng lên BE, lỗi thì hoàn tác (nếu có snapshot)
  const saveOrder = async (nextLists, affectedIds, snapshot) => {
    const items = nextLists
      .filter((l) => affectedIds.includes(l.id))
      .flatMap((l) => l.cards.map((c, i) => ({ id: c.id, listId: l.id, status: l.legacy_status || "todo", position: i })));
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
      list_id: listId,
      position: list.cards.length,
    };
    setLists((prev) =>
      prev.map((l) => (l.id === listId ? { ...l, cards: [...l.cards, card] } : l))
    );
    try {
      const created = await createTask({
        id: card.id,
        title: card.title,
        boardId: id,
        listId: card.list_id,
        position: card.position,
      });
      setLists((prev) => prev.map((column) => ({
        ...column,
        cards: column.cards.map((item) => item.id === created.id
          ? { ...item, created_at: created.created_at } : item),
      })));
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  async function saveColumns(request, optimistic) {
    if (readOnly || savingLists) return;
    setSavingLists(true);
    setError("");
    if (optimistic) setLists(optimistic);
    try {
      const columns = await request();
      setLists((current) => {
        const cards = new Map(current.map((l) => [l.id, l.cards]));
        return groupTasks(columns, []).map((l) => ({ ...l, cards: cards.get(l.id) ?? [] }));
      });
    } catch (e) {
      if (optimistic) setLists(lists);
      setError(e.message);
    } finally {
      setSavingLists(false);
    }
  }

  const onDragEnd = async ({ source, destination, type }) => {
    if (readOnly || filtering || !destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    const snapshot = lists;
    if (type === "COLUMN") {
      const ordered = [...lists];
      const [column] = ordered.splice(source.index, 1);
      ordered.splice(destination.index, 0, column);
      return saveColumns(() => reorderLists(id, ordered.map((l) => l.id)), ordered);
    }
    const next = lists.map((l) => ({ ...l, cards: [...l.cards] }));
    const from = next.find((l) => l.id === source.droppableId);
    const to = next.find((l) => l.id === destination.droppableId);
    if (!from || !to) return;

    const [moved] = from.cards.splice(source.index, 1);
    if (!moved) return;
    to.cards.splice(destination.index, 0, { ...moved, list_id: to.id });
    setLists(next);

    await saveOrder(next, [from.id, to.id], snapshot);
  };

  const moveTo = async (card, toId) => {
    if (readOnly || card.list_id === toId) return;
    const snapshot = lists;
    const next = lists.map((l) => ({ ...l, cards: [...l.cards] }));
    const from = next.find((l) => l.id === card.list_id);
    const to = next.find((l) => l.id === toId);
    if (!from || !to) return;

    from.cards = from.cards.filter((c) => c.id !== card.id);
    to.cards.push({ ...card, list_id: toId });
    setLists(next);

    await saveOrder(next, [from.id, to.id], snapshot);
  };

  const moveNext = (card) => {
    const toId = lists[lists.findIndex((l) => l.id === card.list_id) + 1]?.id;
    if (toId) moveTo(card, toId);
  };

  const executeRemoveCard = async (card) => {
    if (readOnly || !card) return;
    const snapshot = lists;
    const next = lists.map((l) =>
      l.id === card.list_id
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
    await saveOrder(next, [card.list_id], null);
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
            {board && (
              <BoardAccess board={board} onRefresh={(updated, people) => {
                setBoard(updated);
                setMembers(people);
              }} />
            )}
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
                <Avatar name={m.name} key={m.id} userId={m.has_avatar ? m.id : null} />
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

      {board && <TaskFilter filter={filter} setFilter={setFilter} members={members}
        active={filtering} count={visible.reduce((n, l) => n + l.cards.length, 0)} />}
      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((c) => (
            <div key={c} className="h-64 animate-pulse border border-line bg-panel/60" />
          ))}
        </div>
      ) : (
        <DragDropContext onDragStart={() => { dragging.current = true; }}
          onDragEnd={(result) => { dragging.current = false; onDragEnd(result); }}>
          <Droppable droppableId="columns" direction="horizontal" type="COLUMN">
            {(area) => (
              <div ref={area.innerRef} {...area.droppableProps}
                className="mt-6 flex items-start gap-4 overflow-x-auto pb-32">
                {visible.map((list, index) => (
                  <Draggable key={list.id} draggableId={`column-${list.id}`} index={index}
                    isDragDisabled={readOnly || filtering || savingLists}>
                    {(drag) => (
                      <div ref={drag.innerRef} {...drag.draggableProps} className="shrink-0">
                        <Column
                          today={today}
                          list={list}
                          dragHandle={drag.dragHandleProps}
                          readOnly={readOnly || filtering || savingLists}
                          onRename={() => setDialog({ action: "rename", list })}
                          onToggleDone={() => saveColumns(() => editList(id, list.id, { isDone: !list.is_done }))}
                          onDelete={() => setDialog({ action: "delete", list })}
                          onAddCard={addCard}
                          onOpen={(card) => setOpenId(card.id)}
                          onMoveNext={index < lists.length - 1 ? moveNext : null}
                          onRemove={(card) => setConfirmCard(card)}
                        />
                      </div>
                    )}
                  </Draggable>
                ))}
                {area.placeholder}
                {!readOnly && !filtering && (
                  <button className="shrink-0 border border-dashed border-neon px-5 py-3 text-neon hover:bg-neon/10"
                    disabled={savingLists} onClick={() => setDialog({ action: "add" })}>
                    + Thêm cột
                  </button>
                )}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}

      <PromptModal
        open={dialog?.action === "add" || dialog?.action === "rename"}
        title={dialog?.list ? "Đổi tên cột" : "Thêm cột"}
        label="Tên cột"
        initialValue={dialog?.list?.name}
        submitText="Lưu"
        onClose={() => setDialog(null)}
        onSubmit={(name) => saveColumns(() => dialog.list
          ? editList(id, dialog.list.id, { name }) : createList(id, name))}
      />
      <ConfirmModal
        open={dialog?.action === "delete"}
        title="Xóa cột"
        message={`Xóa “${dialog?.list?.name}”? Chỉ xóa được cột trống và phải giữ lại ít nhất một cột.`}
        confirmText="Xác nhận xóa"
        onClose={() => setDialog(null)}
        onConfirm={() => saveColumns(() => deleteList(id, dialog.list.id))}
      />

      {openCard && (
        <TaskModal
          key={openCard.id}
          card={openCard}
          today={today}
          done={lists.find((list) => list.id === openCard.list_id)?.is_done}
          onDeadline={async (dates) => {
            const taskId = openCard.id;
            await updateTask(taskId, dates);
            setLists((prev) => prev.map((list) => ({
              ...list,
              cards: list.cards.map((c) => c.id === taskId ? { ...c, ...dates } : c),
            })));
          }}
          columns={lists.map((l) => l.id)}
          columnMeta={Object.fromEntries(lists.map((l) => [l.id, l.meta]))}
          members={members}
          readOnly={readOnly}
          onClose={() => setOpenId(null)}
          onEdit={editCard}
          revision={revision}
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
  const location = useLocation();
  return <BoardContent key={location.key} id={id} />;
}

export default Board;
