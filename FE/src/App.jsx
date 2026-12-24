import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "@/pages/Landing";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";
import PageLoader from "@/components/PageLoader";

const Invite = lazy(() => import("@/pages/Invite"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Workspaces = lazy(() => import("@/pages/Workspaces"));
const Board = lazy(() => import("@/pages/Board"));
const Profile = lazy(() => import("@/pages/Profile"));
const Members = lazy(() => import("@/pages/Members"));

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Phần công khai */}
        <Route path="/" element={<Landing />} />
        <Route path="/invite" element={<Invite />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Phần ứng dụng: ProtectedRoute chặn người chưa đăng nhập */}
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/workspaces" element={<Workspaces />} />
            <Route path="/boards/:id" element={<Board />} />
            <Route path="/workspaces/:id/members" element={<Members />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
