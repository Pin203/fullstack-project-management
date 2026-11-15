import { useEffect, useState } from "react";
import { getComments, createComment, deleteComment, getActivities } from "../api";

const fmt = (d) => new Date(d).toLocaleString("vi-VN");

const activityText = (a) =>
  a.type === "moved"
    ? `đã chuyển thẻ này từ ${a.from_value} sang ${a.to_value}`
    : `đã đổi tên thẻ từ "${a.from_value}" thành "${a.to_value}"`;

function CommentList({ taskId, refreshKey = 0 }) {
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0); // tăng lên để tải lại sau khi gửi bình luận

  useEffect(() => {
    let alive = true;
    Promise.all([getComments(taskId), getActivities(taskId)])
      .then(([c, a]) => {
        if (!alive) return;
        setComments(c);
        setActivities(a);
      })
      .catch((e) => alive && setErr(e.message));
    return () => {
      alive = false;
    };
  }, [taskId, refreshKey, tick]);

  const send = async () => {
    if (!text.trim()) return;
    try {
      await createComment(taskId, text.trim());
      setText("");
      setTick((t) => t + 1);
    } catch (e) {
      setErr(e.message);
    }
  };

  const remove = async (c) => {
    try {
      await deleteComment(c.id);
      setComments((prev) => prev.filter((x) => x.id !== c.id));
    } catch (e) {
      setErr(e.message);
    }
  };

  const timeline = [
    ...comments.map((c) => ({ ...c, kind: "comment" })),
    ...activities.map((a) => ({ ...a, kind: "activity" })),
  ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  return (
    <>
      <ul className="mt-6 space-y-4 border-l border-dim/40 pl-5">
        {timeline.map((item) =>
          item.kind === "activity" ? (
            <li key={`a-${item.id}`} className="relative text-sm text-dim">
              <span className="absolute -left-[26px] top-1.5 h-2 w-2 rounded-full bg-dim" />
              <b className="text-white">{item.user_name ?? "Ẩn danh"}</b> {activityText(item)}
              <span className="ml-2 font-mono text-xs">{fmt(item.created_at)}</span>
            </li>
          ) : (
            <li key={`c-${item.id}`} className="relative rounded-lg border border-dim/40">
              <span className="absolute -left-[26px] top-3 h-2 w-2 rounded-full bg-neon" />
              <div className="flex items-center justify-between border-b border-dim/40 bg-white/5 px-4 py-2 text-sm">
                <span>
                  <b>{item.user_name ?? "Ẩn danh"}</b>
                  <span className="ml-2 font-mono text-xs text-dim">{fmt(item.created_at)}</span>
                </span>
                <button
                  onClick={() => remove(item)}
                  className="font-mono text-xs text-dim hover:text-red-400"
                >
                  Xóa
                </button>
              </div>
              <p className="whitespace-pre-wrap px-4 py-3 text-sm">{item.content}</p>
            </li>
          )
        )}
      </ul>

      <h3 className="mt-8 mb-2 font-semibold">Thêm bình luận</h3>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            send();
          }
        }}
        rows={4}
        placeholder="Viết bình luận... (Ctrl+Enter để gửi)"
        className="w-full resize-none rounded border border-dim/40 bg-transparent p-3 text-sm outline-none focus:border-neon"
      />
      {err && <p className="mt-2 font-mono text-xs text-red-400">{err}</p>}
      <div className="mt-2 flex justify-end">
        <button
          onClick={send}
          disabled={!text.trim()}
          className="rounded bg-neon/20 px-4 py-1.5 font-mono text-sm text-neon hover:bg-neon/30 disabled:opacity-40"
        >
          Bình luận
        </button>
      </div>
    </>
  );
}

export default CommentList;