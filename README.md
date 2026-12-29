# Laria Real Estate — phiên bản khởi tạo

## Chạy local
Yêu cầu Node.js 20 trở lên.

```bash
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal (thường là http://localhost:5173).

## Build
```bash
npm run build
npm run preview
```

## Deploy Vercel
1. Giải nén source và đẩy toàn bộ thư mục lên GitHub.
2. Vào Vercel → Add New → Project → Import Git Repository.
3. Framework Preset: Vite.
4. Build Command: `npm run build`.
5. Output Directory: `dist`.
6. Deploy.

## Đường dẫn
- `/` — Website khách hàng.
- `/apartment/LA001` — Chi tiết căn hộ.
- `/admin` — Dashboard nội bộ.
- `/admin/apartments` — Quản lý căn hộ.

## Lưu ý quan trọng
Đây là bản frontend MVP để dựng giao diện và kiểm tra luồng nghiệp vụ. Dữ liệu mẫu được lưu trong localStorage của trình duyệt hiện tại. Chưa có đăng nhập/phân quyền bảo mật thật, database dùng chung, Google Sheets/Drive API, upload ảnh thật hoặc đồng bộ nhiều nhân viên. Không sử dụng dữ liệu mẫu như dữ liệu kinh doanh chính thức.

Các bước tiếp theo:
1. Chuẩn hóa/import dữ liệu Google Sheets.
2. Thiết lập backend và database dùng chung.
3. Xây dựng đăng nhập và phân quyền server-side.
4. Tích hợp Google Drive và lưu trữ ảnh.
5. Bổ sung form thêm/sửa căn hộ và lịch sử hoạt động.
