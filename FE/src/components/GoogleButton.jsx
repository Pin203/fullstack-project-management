import { GoogleLogin } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";
import { googleLogin } from "../api";
import { setAuth } from "../utils/auth";

// Nút "Đăng nhập với Google" dùng chung cho trang Login và Register.
// text: "signin_with" (Đăng nhập với Google) hoặc "signup_with" (Đăng ký với Google)
function GoogleButton({ text = "signin_with", onError }) {
  const navigate = useNavigate();
  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()) return null;

  async function handleSuccess(credentialResponse) {
    try {
      const data = await googleLogin(credentialResponse.credential);
      setAuth(data.token, data.user);
      navigate(sessionStorage.getItem("pendingInvite") ? "/invite" : "/workspaces");
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="flex justify-center">
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => onError("Đăng nhập Google thất bại")}
        text={text}
        theme="filled_black"
      />
    </div>
  );
}

export default GoogleButton;
