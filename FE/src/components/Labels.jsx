import { useState } from "react";
import { labels } from "../utils/labels";

export default function Labels({ selected = [], onChange }) {
  const [busy, setBusy] = useState(false);
  if (!onChange && !selected.length) return null;

  async function toggle(key) {
    setBusy(true);
    try {
      await onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="my-2 flex flex-wrap gap-1.5">
      {Object.entries(labels).map(([key, [name, color]]) => {
        const active = selected.includes(key);
        const style = `rounded px-2 py-1 text-xs ${color}`;
        if (!onChange) return active && <span key={key} className={style}>{name}</span>;
        return (
          <button type="button" key={key} aria-pressed={active} disabled={busy}
            className={`${style} ${active ? "ring-1 ring-current" : "opacity-75"}`}
            onClick={() => toggle(key)}>
            {active && "✓ "}{name}
          </button>
        );
      })}
    </span>
  );
}
