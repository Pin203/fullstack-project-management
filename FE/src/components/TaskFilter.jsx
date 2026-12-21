import { labels } from "../utils/labels";

export default function TaskFilter({ filter, setFilter, members, active, count }) {
  function field(key) {
    return {
      className: "min-w-0 max-w-full border border-line bg-panel px-3 py-2 text-sm text-ink",
      value: filter[key] ?? "",
      onChange: (e) => setFilter({ ...filter, [key]: e.target.value }),
    };
  }
  return (
    <section aria-label="Lọc thẻ" className="mt-4 flex flex-wrap items-center gap-2">
      <input type="search" aria-label="Tìm thẻ" placeholder="Tìm tên hoặc mô tả thẻ…" {...field("query")} />
      <select aria-label="Người phụ trách" {...field("person")}>
        <option value="">Mọi người</option>
        <option value="unassigned">Chưa giao</option>
        {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <select aria-label="Lọc theo nhãn" {...field("label")}>
        <option value="">Mọi nhãn</option>
        {Object.entries(labels).map(([key, [name]]) => <option key={key} value={key}>{name}</option>)}
      </select>
      <select aria-label="Lọc theo hạn" {...field("due")}>
        <option value="">Mọi thời hạn</option>
        <option value="late">Quá hạn</option>
        <option value="today">Đến hạn hôm nay</option>
        <option value="future">Còn hạn</option>
        <option value="none">Chưa đặt hạn</option>
        <option value="done">Đã hoàn thành</option>
      </select>
      {active && <>
        <button className="p-2 text-sm text-neon" onClick={() => setFilter({})}>Xóa bộ lọc</button>
        <p role="status" className="w-full text-xs text-dim">
          {count} thẻ · Xóa bộ lọc để thêm thẻ, sửa cột hoặc kéo thả.
        </p>
      </>}
    </section>
  );
}
