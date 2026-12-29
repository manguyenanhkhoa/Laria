# Laria Drive Sync — pilot scanner

## Mục tiêu giai đoạn 1
Quét thử **một thư mục dự án** trong Google Drive, giữ nguyên cấu trúc thư mục con thành album, liệt kê ảnh theo từng album và ghi nhận tài liệu riêng. Script chỉ đọc metadata; không tải, di chuyển, đổi tên, xóa hoặc công khai file.

## Cài đặt
1. Đăng nhập đúng Google account có quyền xem thư mục dự án được chia sẻ.
2. Mở https://script.google.com/ và tạo một Apps Script project mới.
3. Thay nội dung `Code.gs` bằng file Code.gs trong thư mục này.
4. Trong `CONFIG.ROOT_FOLDER_ID`, dán ID của **một thư mục dự án thử nghiệm**. Lấy ID từ URL Drive có dạng `https://drive.google.com/drive/u/1/folders/FOLDER_ID`.
5. Chọn hàm `testDriveAccess` rồi bấm Run. Cấp quyền Google Drive khi được hỏi.
6. Nếu chạy thành công, chọn `scanProjectFolder` rồi Run.
7. Mở **Execution log** để xem JSON kết quả và SUMMARY.

## Quy tắc quét
- Thư mục gốc là dự án.
- Mỗi thư mục con (kể cả thư mục lồng sâu) là một album riêng.
- Tên album được giữ nguyên hoàn toàn; không tự bóc giá hoặc loại phòng từ tên như `2PN - 10tr9`.
- Ảnh nằm trực tiếp trong thư mục gốc được gom vào album `Ảnh trong thư mục chính`.
- File không phải ảnh (ví dụ DOCX) được ghi vào `documents`, không đưa vào album ảnh.
- Mỗi ảnh được nhận diện bằng Drive file ID để chuẩn bị chống trùng ở giai đoạn sau.

## Giới hạn pilot
- Mặc định giới hạn 5.000 file và độ sâu thư mục 8 cấp để tránh chạy quá lâu.
- Đây là công cụ kiểm tra cấu trúc và quyền truy cập, chưa phải pipeline đồng bộ R2.
- Chưa có API token, Web App public endpoint, hoặc quyền truy cập từ website. Không đưa script này lên production trước khi hoàn thiện backend, xác thực và kiểm soát quyền.
- Nếu thư mục nằm trong Shared with me, tài khoản chạy Apps Script phải được cấp quyền truy cập trực tiếp. Không bật chia sẻ công khai.

## Kết quả cần gửi lại
Sau khi chạy `scanProjectFolder`, gửi lại phần SUMMARY và vài dòng đầu của JSON (không gửi thông tin riêng tư không cần thiết). Từ đó mới chốt mapping album và xây dựng bước đồng bộ ảnh sang R2 theo lô.
