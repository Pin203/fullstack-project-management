import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import { getProfile } from "../api";
import { getSavedUser, setAuth } from "../utils/auth";

export default function Layout() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  function applyProfile(user) {
    setProfile(user);
    setAuth(null, { id: user.id, name: user.name, email: user.email });
  }

  useEffect(() => {
    let active = true;
    getProfile().then((user) => {
      if (active) applyProfile(user);
    }).catch((e) => {
      if (active) setError(e.message);
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={profile ?? getSavedUser()} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet context={{ profile, applyProfile, error }} />
      </main>
    </div>
  );
}
