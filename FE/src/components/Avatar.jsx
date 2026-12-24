import { useEffect, useState } from "react";
import { getAvatar } from "../api";

export default function Avatar({ name, src, userId, className = "h-7 w-7 text-xs" }) {
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!userId) return;
    let active = true;
    getAvatar(userId).then(({ avatar }) => {
      if (active) setLoaded({ userId, avatar });
    }).catch(() => {});
    return () => { active = false; };
  }, [userId]);
  const image = src || (userId && loaded?.userId === userId && loaded.avatar);
  return (
    <span title={name} aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-elevated font-semibold text-neon ring-1 ring-neon/30 ${className}`}>
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> :
        Array.from(name?.trim() || "?")[0].toUpperCase()}
    </span>
  );
}
