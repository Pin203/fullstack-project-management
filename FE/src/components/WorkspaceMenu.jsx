import { useState } from "react";
import { Link } from "react-router-dom";
import { GearIcon, TrashIcon, UsersIcon } from "./Icons";

const item = "flex w-full items-center gap-2 px-3 py-2 text-left";

function WorkspaceMenu({ ws, onDelete }) {
    const [open, setOpen] = useState(false);

    return (
        // bấm ra ngoài (mất focus) thì đóng menu
        <div
            className="relative"
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
        >
            <button
                type="button"
                aria-label="Cài đặt workspace"
                onClick={() => setOpen(!open)}
                className="border border-line bg-panel p-2 text-ink hover:border-neon hover:text-neon"
            >
                <GearIcon className="h-4 w-4" />
            </button>

            {open && (
                <div className="absolute right-0 top-full z-20 mt-1 w-48 border border-line bg-elevated py-1 font-mono text-xs shadow-glow">
                    <Link to={`/workspaces/${ws.id}/members`} className={`${item} text-ink hover:text-neon`}>
                        <UsersIcon className="h-3.5 w-3.5" />
                        Thành viên ({ws.members})
                    </Link>

                    {ws.role === "admin" && (
                        <button
                            type="button"
                            onClick={() => {
                                setOpen(false);
                                onDelete(ws);
                            }}
                            className={`${item} text-magenta hover:bg-magenta/10`}
                        >
                            <TrashIcon className="h-3.5 w-3.5" />
                            Xóa workspace
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export default WorkspaceMenu;