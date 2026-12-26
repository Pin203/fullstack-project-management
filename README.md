# Ứng dụng quản lý công việc 

Ứng dụng web quản lý công việc theo mô hình **Workspace → Project → Board → Task**, có đăng nhập (email/mật khẩu và Google), mời thành viên và phân quyền theo vai trò.

> Dự án đang trong quá trình phát triển

## Tính năng

- Đăng ký, đăng nhập bằng email/mật khẩu (mã hóa bằng bcrypt) hoặc **Google OAuth**
- Xác thực bằng **JWT**, các API quan trọng đều yêu cầu đăng nhập
- Chia công việc theo 4 lớp: Workspace, Project, Board, Task
- Mời thành viên vào workspace bằng email
  - Mọi người nhận phải đăng nhập đúng email và xác nhận liên kết một lần trong 24 giờ. Gửi lại sẽ vô hiệu hóa link cũ.
  - Backend cần SMTP_USER và SMTP_PASS cho Gmail, APP_URL là địa chỉ frontend HTTPS (HTTP chỉ dùng khi chạy localhost). Cấu hình máy chủ frontend trả index.html cho /invite. Lời mời trước khi cập nhật cần gửi lại.
- Phân quyền theo vai trò: `admin`, `member`, `viewer` (không cho xóa hoặc hạ quyền admin cuối cùng)
- Trang chủ hiển thị workspace của tôi cùng project, board và số lượng task

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Frontend | React 19, Vite, React Router 7, Tailwind CSS 4, `@react-oauth/google` |
| Backend | Node.js, Express 5, mysql2, bcryptjs, jsonwebtoken, google-auth-library |
| Database | MySQL (chạy bằng XAMPP hoặc MySQL server bất kỳ) |

## Cấu trúc thư mục

```
demotreo/
├── BE/                          Backend (Node.js + Express)
│   ├── config/db.js             Kết nối MySQL (connection pool)
│   ├── Router/                  Khai báo URL nào gọi hàm nào
│   ├── Controller/              Nhận request, xử lý, trả response
│   ├── Model/                   Nơi duy nhất viết câu SQL
│   ├── Middleware/auth.js       Kiểm tra JWT
│   ├── utils/                   Tạo token, tự nhận lời mời khi đăng ký
│   └── index.js                 Khởi động server, gắn các Router
└── FE/                          Frontend (React + Vite)
    └── src/
        ├── pages/               Landing, Login, Register, Workspaces, Board
        ├── components/          Header, Footer, Layout, ProtectedRoute, GoogleButton
        ├── api.js               Hàm gọi API dùng chung
        └── App.jsx              Khai báo route
```

Backend theo mô hình **Router → Controller → Model**:

```
Frontend → Router (chọn hàm theo URL + method) → Controller (xử lý) → Model (SQL) → MySQL
```

## Yêu cầu

- [Node.js](https://nodejs.org) bản LTS
- MySQL (hoặc XAMPP)
- Google OAuth Client ID (nếu muốn dùng đăng nhập Google) lấy tại [Google Cloud Console](https://console.cloud.google.com/apis/credentials)

## Cài đặt và chạy

### 1. Clone dự án

```bash
git clone https://github.com/<ten-ban>/demotreo.git
cd demotreo
```

### 2. Tạo database

Tạo database trống tên `treollo`, chọn database đó trong phpMyAdmin và nhập `BE/sql/init.sql` một lần.

### 3. Chạy Backend

```bash
cd BE
npm install
```

Tạo file `BE/.env`:

```env
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=
DB_NAME=treollo
DB_PORT=3306
JWT_SECRET=mot_chuoi_bi_mat_bat_ky
GOOGLE_CLIENT_ID=<google-client-id-cua-ban>
```

Chạy server:

```bash
npm run dev     # tự restart khi sửa code (nodemon)
npm start       # chạy thường
```

Server chạy tại `http://localhost:3000`. Terminal sẽ in `Ket noi MySQL thanh cong` khi kết nối DB thành công.

### 4. Chạy Frontend

```bash
cd FE
npm install
```

Tạo file `FE/.env`:

```env
VITE_API_URL=http://localhost:3000/api
VITE_GOOGLE_CLIENT_ID=<google-client-id-cua-ban>
```

```bash
npm run dev
```

Mở địa chỉ Vite in ra terminal (mặc định `http://localhost:5173`).

## Database

Bản cài mới có 12 bảng và view `board_access`, không chứa dữ liệu mẫu. Không chạy lại các migration đã có trong bản khởi tạo.

Với database đang sử dụng, hãy sao lưu và chỉ chạy các bước nâng cấp còn thiếu theo từng PR. Không nhập `init.sql`.

## API

Địa chỉ gốc: `http://localhost:3000/api`. Các route có dấu 🔒 cần header `Authorization: Bearer <token>`.



Mã trạng thái thường gặp: `200` thành công, `201` tạo mới, `400` dữ liệu sai, `401` chưa đăng nhập hoặc token sai, `403` không đủ quyền, `404` không tìm thấy, `500` lỗi server.



## Đóng góp

Mọi đóng góp đều được hoan nghênh: fork dự án, tạo nhánh mới, commit và mở Pull Request.

## Giấy phép

Chưa chọn giấy phép. Thêm file `LICENSE` (ví dụ MIT) nếu muốn mở mã nguồn.
### Cột tùy chỉnh theo board (chỉ nâng cấp database cũ chưa có lists)

Trước khi khởi động phiên bản này, dừng ghi dữ liệu và sao lưu cả cấu trúc lẫn dữ liệu. Kiểm tra `DB_NAME` và thông tin kết nối trong `BE/.env`. Nên thử trên bản sao trước.

```sh
cd BE
node scripts/migrateLists.js
# Chỉ chạy sau khi kiểm tra đúng database, số board và số thẻ
node scripts/migrateLists.js --apply
```

Lệnh đầu chỉ kiểm tra. Lệnh sau tạo bảng `lists`, gán `tasks.list_id` theo board và trạng thái cũ, kiểm tra số thẻ rồi thêm khóa ngoại. Nếu có lỗi, giữ ứng dụng dừng để kiểm tra. MySQL tự commit thay đổi cấu trúc nên cần khôi phục bản sao lưu và phiên bản code cũ nếu muốn hoàn tác.

Mỗi board mới có bốn cột mặc định. Trạng thái cũ ngoài bốn mã mặc định được chuyển thành cột riêng, trạng thái rỗng vào Cần làm. Sau chuyển đổi, dùng `list_id` để xác định cột và `lists.is_done` để tính tiến độ. `tasks.status` chỉ giữ để tương thích, không phản ánh đầy đủ các cột tùy chỉnh.

Kéo tiêu đề cột để đổi thứ tự. Thành viên có quyền sửa có thể thêm, đổi tên, đánh dấu cột hoàn thành và xóa cột trống nếu bảng còn cột khác. Người xem chỉ có quyền đọc.
