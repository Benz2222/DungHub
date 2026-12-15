# Bản vẽ giao diện (wireframe)

Dũng tự vẽ giao diện ở đây. Claude code frontend theo bản vẽ này.

## Cách vẽ

1. Cài extension **Excalidraw** cho VS Code (`pomdtr.excalidraw-editor`), rồi mở file `.excalidraw` là vẽ được ngay. Không cài thì kéo file vào https://excalidraw.com, vẽ xong bấm Save (Ctrl+S) để tải về và chép đè lại file vào đây.
2. Mỗi file là một trang, có 2 khung: máy tính 1440x900 và điện thoại 390x844. Vẽ bên trong khung.
3. Muốn sửa giao diện đang có: chụp màn hình trang, dán vào khung (Ctrl+V), rồi vẽ đè lên.
4. Ghi chú đặt ngoài khung, dùng **màu đỏ**, ví dụ "nút này bấm thì mở form", "danh sách này cuộn ngang".
5. Vẽ xong, xuất thêm ảnh PNG cùng tên (ví dụ `01-hom-nay.png`) để Claude nhìn được bố cục.

| File | Trang |
|---|---|
| `00-dang-nhap` | Đăng nhập, đăng ký, quên mật khẩu. **Đã chốt**, xem `00-dang-nhap-demo.html` |
| `01-hom-nay` | Hôm nay |
| `02-lo-trinh` | Lộ trình |
| `03-xin-viec` | Xin việc: danh sách đơn |
| `04-chi-tiet-don` | Xin việc: chi tiết một đơn |
| `05-cau-hoi` | Ngân hàng câu hỏi |
| `06-cv` | CV |
| `07-phong-van` | Phỏng vấn thử |
| `08-lich-hoc` | Lịch học |
| `09-vi` | Ví |

Trang nào chưa vẽ thì giữ nguyên file trống. Không cần vẽ đẹp, chỉ cần rõ vị trí và nội dung.

## Luật cho Claude khi code theo bản vẽ

- Chỉ làm trang Dũng chỉ định, đọc file `.excalidraw` (chữ, vị trí, ghi chú) và ảnh PNG cùng tên nếu có.
- Bản vẽ quyết định **bố cục**: có những phần nào, nằm đâu, thứ tự, to nhỏ ra sao, trên điện thoại xếp thế nào.
- Màu, font, bo góc, chủ đề biển vẫn theo `docs/ui-design.md`, trừ khi ghi chú trong bản vẽ nói khác.
- Bản vẽ khác `docs/ui-design.md` hoặc có phần backend chưa hỗ trợ: hỏi Dũng trước, không tự đoán.
- Không đổi API hay database chỉ vì bản vẽ, trừ khi Dũng đồng ý.
- Làm xong: chụp màn hình trang ở cả 2 cỡ, đặt cạnh bản vẽ, nói rõ chỗ nào chưa giống.
