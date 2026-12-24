import { useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { saveProfile } from "../api";
import Avatar from "../components/Avatar";
import { ArrowLeftIcon } from "../components/Icons";
import { preparePhoto } from "../utils/photo";

function ProfileForm({ profile, applyProfile }) {
  const file = useRef(null);
  const [name, setName] = useState(profile.name);
  const [photo, setPhoto] = useState(profile.avatar);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const dirty = name !== profile.name || photo !== profile.avatar;

  function clearStatus() {
    setError("");
    setSaved(false);
  }

  async function choose(e) {
    const selected = e.target.files?.[0];
    e.target.value = "";
    if (!selected) return;
    clearStatus();
    setBusy(true);
    try {
      setPhoto(await preparePhoto(selected));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (!dirty || busy || !name.trim()) return;
    setBusy(true);
    clearStatus();
    try {
      const user = await saveProfile({
        name: name.trim(),
        ...(photo !== profile.avatar ? { avatar: photo } : {}),
      });
      applyProfile(user);
      setName(user.name);
      setPhoto(user.avatar);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 overflow-hidden rounded-xl border border-line bg-panel">
      <div aria-hidden="true" className="h-24 border-b border-line bg-gradient-to-r from-neon/20 via-sky-500/10 to-magenta/20" />
      <div className="px-5 pb-6 sm:px-9 sm:pb-9">
        <div className="-mt-12 flex flex-wrap items-end gap-4">
          <Avatar name={name} src={photo} className="h-28 w-28 border-4 border-panel text-4xl" />
          <div className="flex flex-wrap items-center gap-4 pb-1">
            <input hidden type="file" ref={file} accept="image/jpeg,image/png,image/webp" onChange={choose} />
            <button type="button" disabled={busy} onClick={() => file.current.click()}
              className="rounded-md border border-neon/60 bg-void px-4 py-2 text-sm font-semibold text-neon hover:bg-neon/10">
              {photo ? "Đổi ảnh" : "Chọn ảnh"}
            </button>
            {photo && <button type="button" className="py-2 text-sm text-magenta" disabled={busy}
              onClick={() => { clearStatus(); setPhoto(null); }}>Gỡ ảnh</button>}
          </div>
        </div>
        <p className="mt-4 text-sm text-dim">JPG, PNG hoặc WebP tối đa 5 MB. Ảnh được cắt vuông từ giữa.</p>
        <label className="mt-7 block text-sm font-medium">
          Tên hiển thị
          <input className="mt-2 block w-full rounded-md border border-line bg-void px-4 py-3 focus:border-neon focus:outline-none"
            value={name} required maxLength={255} autoComplete="name" disabled={busy}
            onChange={(e) => { clearStatus(); setName(e.target.value); }} />
        </label>
        <p className="mt-2 text-xs text-dim">Tên và ảnh sẽ hiển thị với thành viên cùng Workspace.</p>
        <div className="my-6 grid gap-5 text-sm sm:grid-cols-[2fr_1fr]">
          <div className="min-w-0"><p className="text-dim">Email đăng nhập</p>
            <p className="mt-1 break-all">{profile.email}</p></div>
          <div><p className="text-dim">Ngày tham gia</p>
            <p className="mt-1">{profile.created_at ? new Date(profile.created_at).toLocaleDateString("vi-VN") : "—"}</p></div>
        </div>
        {error && <p role="alert" className="mb-3 text-sm text-magenta">{error}</p>}
        <div className="flex flex-wrap items-center justify-end gap-4 border-t border-line pt-5">
          <span role="status" className="mr-auto text-sm text-emerald">{saved && "✓ Đã lưu hồ sơ"}</span>
          {dirty && <button type="button" disabled={busy} className="py-2 text-sm text-dim"
            onClick={() => { clearStatus(); setPhoto(profile.avatar); setName(profile.name); }}>Hủy</button>}
          <button disabled={busy || !dirty || !name.trim()} type="submit"
            className="chamfer bg-neon px-6 py-3 text-sm font-bold text-void hover:bg-white disabled:opacity-50">
            {busy ? "Đang xử lý…" : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function Profile() {
  const { profile, applyProfile, error } = useOutletContext();
  return (
    <div className="mx-auto max-w-2xl text-ink">
      <Link to="/workspaces" className="inline-flex items-center gap-2 text-sm text-neon hover:underline">
        <ArrowLeftIcon className="h-4 w-4" /> Quay lại Workspace
      </Link>
      <h1 className="mt-6 text-2xl font-semibold">Hồ sơ cá nhân</h1>
      {profile ? <ProfileForm profile={profile} applyProfile={applyProfile} /> :
        <p className="mt-4" role="status">{error || "Đang tải hồ sơ…"}</p>}
    </div>
  );
}
