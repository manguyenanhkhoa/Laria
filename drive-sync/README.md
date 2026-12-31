# Laria Drive Sync — Google Sheets linked-folder scanner

## Mục tiêu
Đọc Google Sheets nguồn để tìm link thư mục Google Drive của từng dự án, sau đó quét metadata ảnh/video/tài liệu trong từng thư mục. Tên thư mục con được giữ nguyên làm tên album. Script chỉ đọc dữ liệu, không sửa sheet hoặc Drive.

## Cấu hình hiện tại
- Spreadsheet ID: `1UVbc90Puy8cPzw8gkRZeSyzPfOXi1Q6Y5TOytY6MUKI`
- Sheet GID: `1849925435`
- Mỗi lần chạy xử lý 5 dòng sheet.
- Tự tìm cột có tiêu đề liên quan Drive/folder/link/ảnh/hình/photo/image.
- Tự tìm cột tên dự án/địa chỉ nếu có tiêu đề phù hợp.
- Nếu không phát hiện cột link qua tiêu đề, script thử tìm URL Drive trong các ô của từng dòng.

## Cài đặt / cập nhật Apps Script
1. Mở Apps Script project đang dùng.
2. Mở file `Code.gs`, thay toàn bộ nội dung bằng bản mới trong file này trên GitHub.
3. Bấm Save.
4. Chọn hàm `startSheetScan` và bấm Run. Cấp quyền Google Sheets và Google Drive nếu được hỏi.
5. Mở Execution log, kiểm tra `SHEET_READY`: tên sheet, dòng tiêu đề, cột link, cột tên dự án.
6. Chọn `scanNextSheetBatch` và Run lặp lại đến khi xuất hiện `DONE`.

## Lưu ý
- Google account chạy Apps Script phải có quyền xem spreadsheet và từng thư mục Drive được liên kết.
- Link cần là link thư mục dạng `https://drive.google.com/drive/folders/FOLDER_ID` hoặc `https://drive.google.com/drive/u/0/folders/FOLDER_ID`. Link file ảnh không được xem là thư mục dự án.
- Nếu link được gắn vào text bằng Insert link hoặc HYPERLINK, script sẽ thử đọc URL đích.
- Nếu một dòng không có link folder hợp lệ, dòng đó được bỏ qua.
- Nếu có lỗi quyền hoặc ID không phải thư mục, script ghi `PROJECT_ERROR` và tiếp tục các dòng sau.
- Kết quả hiện chỉ là metadata và số lượng. Chưa tải ảnh lên R2, chưa tạo public URL, chưa thay đổi Drive.
- Sau khi xem `SHEET_READY`, nếu cột link/tên dự án nhận diện sai, dừng lại và gửi log để điều chỉnh trước khi quét toàn bộ.

## Hàm
- `startSheetScan()`: khởi tạo lần quét từ spreadsheet đã cấu hình.
- `scanNextSheetBatch()`: quét 5 dòng tiếp theo, lưu tiến độ.
- `resetSheetScan()`: xóa tiến độ hiện tại để bắt đầu lại.


## Phase 3 — tạo danh mục file chi tiết
Sau khi scan tổng quan hoàn tất, dùng hàm `startManifestExport()` trong Apps Script.
- Script tạo tab mới `LARIA_SYNC_MANIFEST` trong cùng spreadsheet.
- Mỗi dòng là một file Drive, gồm source row, tên dự án, project folder ID, album name/path, album folder ID, file name/ID, MIME type, size và modified time.
- Tự chạy nền theo lô 5 dòng sheet mỗi phút và tự dừng khi hoàn tất.
- Chỉ ghi metadata vào tab mới; không thay đổi sheet QUẬN 1, không tải file, không đổi quyền chia sẻ, không upload lên R2.
- Hàm này xóa nội dung tab `LARIA_SYNC_MANIFEST` nếu tab đã tồn tại để tạo manifest mới.
- Khi log có `MANIFEST_DONE`, manifest đã sẵn sàng để dùng làm nguồn mapping cho bước upload R2.
