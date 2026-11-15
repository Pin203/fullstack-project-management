import { Routes, Route, Navigate } from "react-router-dom";

//  1. Phần công khai (chưa đăng nhập): trang giới thiệu, đăng nhập, đăng ký
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
//  2. Phần ứng dụng (đã đăng nhập): có Header làm việc, danh sách workspace, bảng task...
import ProtectedRoute from "@/components/ProtectedRoute";
import Board from "@/pages/Board";
import Workspaces from "@/pages/Workspaces";
import Layout from "@/components/Layout";
import Members from "@/pages/Members";
function App() {
  return (  
    <Routes>
      {/* Phần công khai */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Phần ứng dụng: ProtectedRoute chặn người chưa đăng nhập */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/workspaces" element={<Workspaces />} />
          <Route path="/boards/:id" element={<Board />} />
         <Route path="/workspaces/:id/members" element={<Members />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;