# Thiết kế giao diện DungHub

Chủ đề từ 15/12/2026: **biển**. [ui-mockup.html](ui-mockup.html) là bản vẽ đầu tiên, chỉ còn đúng về nội dung từng trang.

## Chủ đề biển

- Mỗi trang là một cột nước: trời và sóng ở đầu trang, nước sâu dần, đáy có cát và san hô. Chế độ tối là biển sâu ban đêm.
- Mỗi trang một con vật, dùng ở đầu trang và lúc trang trống: cá voi (Hôm nay), rùa (Lộ trình), cua (Xin việc), bạch tuộc (Lịch học), cá nóc (Ví).
- Con vật là hình tự vẽ bằng SVG trong `frontend/src/components/Creatures.tsx`. Không dùng hình, tên hay logo của Pokemon hoặc thương hiệu khác.
- Ba ô số liệu ở Hôm nay là bể nước, mực nước bằng phần trăm. Thanh 12 tuần có con rùa đứng ở hôm nay.
- Cảnh biển chỉ để trang trí: nằm sau nội dung, không bắt chuột, trình đọc màn hình bỏ qua, đứng yên khi máy bật giảm chuyển động.
- Tiêu đề và số lớn dùng font Baloo 2, chữ thường dùng Be Vietnam Pro. Cả hai nằm trong app, không tải từ ngoài.

## Phải giữ

- Nền xanh dương, nội dung nằm trên thẻ trắng.
- 5 trang: Hôm nay, Lộ trình, Xin việc, Lịch học, Ví.
- Mở app là thấy ngay hôm nay cần làm gì.
- Giao diện tiếng Việt, số tiền dạng `1.240.000đ`, ngày dạng `14/12`.
- Màu có ý nghĩa như bảng dưới. Luôn kèm chữ hoặc icon, không chỉ dựa vào màu.

## Được làm đẹp hơn

Font chữ, khoảng cách, bo góc, đổ bóng, hiệu ứng chuyển động, biểu đồ, bố cục trong từng trang. Nếu có skill UI trong `.claude/skills/` thì dùng skill đó cho các phần này.

## Màu

| Vai trò | Mã |
|---|---|
| Nền trang | `#185FA5`, nhạt hơn một chút ở mặt nước, đậm hơn ở đáy |
| Trời đầu trang | `#BFE0FA` tới `#F1F9FF`, chữ `#042C53` |
| Menu | `#042C53` |
| Mục menu đang chọn | nền `#378ADD`, chữ `#021A33` |
| Thẻ nội dung | `#FFFFFF` |
| Chữ chính trên thẻ | `#042C53` |
| Chữ phụ trên thẻ | `#5F5E5A` |
| Nút chính | nền `#FAC775`, chữ `#412402` |

| Ý nghĩa | Nền | Chữ | Đậm |
|---|---|---|---|
| Lộ trình (tím) | `#EEEDFE` | `#3C3489` | `#7F77DD` |
| Xin việc, ăn uống (cam) | `#FAECE7` | `#712B13` | `#D85A30` |
| Tốt, đạt, offer (xanh lá) | `#E1F5EE` | `#085041` | `#1D9E75` |
| Cần chú ý, Ví (vàng) | `#FAEEDA` | `#633806` | `#BA7517` |
| Gấp, thiếu, trượt (đỏ) | `#FCEBEB` | `#791F1F` | `#E24B4A` |
| Trung tính (xanh dương) | `#E6F1FB` | `#0C447C` | `#378ADD` |

Khai báo một chỗ dưới dạng biến CSS, không viết mã màu rải rác.

## Từng trang

| Trang | Nội dung |
|---|---|
| Hôm nay | 3 số liệu nhanh, việc nên làm, sắp tới, commit và LeetCode, thanh 12 tuần |
| Lộ trình | Thẻ từng giai đoạn, thanh tiến độ, danh sách tick |
| Xin việc | Cột theo trạng thái; mở đơn xem chi tiết, lịch sử, kết quả chấm JD |
| Lịch học | Danh sách theo ngày, nhãn màu theo loại |
| Ví | Đã chi so với ngân sách, chia theo nhóm, ô ghi nhanh |

## Trang đăng nhập (đã chốt 15/12/2026)

Làm giống [wireframes/00-dang-nhap-demo.html](wireframes/00-dang-nhap-demo.html), Dũng đã duyệt. Bản phác gốc: `wireframes/00-dang-nhap.excalidraw`.

- Nền là **bãi biển** nhìn ngang, không phải cột nước: trời (mặt trời, mây, chim) ở trên, biển ở giữa, cát ở dưới.
- Sóng ở bờ đánh lên cát rồi rút ra, 2 lớp sóng có bọt trắng lệch nhau, cát chỗ sóng rút sẫm lại.
- Con vật ngồi phao bơi: rùa và cá nóc nổi trên biển, cua ngồi phao trên cát, bạch tuộc dưới ô cầm ly nước, cá voi ở xa. Dùng con vật trong `Creatures.tsx`, không dùng Pokemon.
- Thanh trên: logo bên trái, 2 nút Đăng nhập / Đăng ký góc phải.
- **Mở trang chỉ thấy bãi biển**, không có thẻ. Bấm Đăng nhập hoặc Đăng ký ở thanh trên thì thẻ mới hiện, nảy nhẹ lên, con trỏ vào ô đầu tiên. Bấm nút đang sáng lần nữa, nút ×, phím Esc hoặc bấm ra bãi biển thì thẻ đóng. Link `#dang-nhap` mở thẳng thẻ đăng nhập (dùng cho link xác nhận email, đặt lại mật khẩu).
- Mở trang chỉ thấy bãi biển, chưa có thẻ. Bấm "Đăng nhập" hoặc "Đăng ký" ở thanh trên thì thẻ nảy lên và con trỏ vào ô đầu tiên. Đóng bằng nút ×, phím Esc, bấm ra ngoài thẻ, hoặc bấm lại nút đang sáng; đóng xong focus về nút vừa bấm. Link có `#dang-nhap` mở thẳng thẻ đăng nhập.
- Thẻ trắng ở giữa, nằm đè lên đường bờ. Máy tính: nhãn "Tài khoản" và "Mật khẩu" nằm bên trái ô nhập. Điện thoại: nhãn nằm trên ô.
- "Tài khoản" là ô email. Giữ đủ chức năng đang có: hiện mật khẩu, ghi nhớ, quên mật khẩu, đăng ký, xác nhận email.
- Điện thoại chỉ giữ cua, bạch tuộc và ô (ẩn cả vỏ sò, sao biển, bóng). Cảnh biển chỉ để trang trí: `aria-hidden`, không bắt chuột. Bật giảm chuyển động thì cảnh và hiệu ứng nảy đứng yên.

## Ngày và đêm

- Nút "Biển ban ngày" / "Biển ban đêm" ở thanh trên trang đăng nhập và trong cụm nút của menu. Điện thoại chỉ hiện biểu tượng mặt trời hoặc mặt trăng.

## Nhạc nền

- Nút 🎵 "Tắt nhạc" / "Bật nhạc" và thanh âm lượng nhỏ, trên thanh trên của trang đăng nhập và ở cụm nút của menu. Điện thoại chỉ hiện 🎵 và thanh âm lượng, chữ vẫn đọc được bằng trình đọc màn hình.
- Mở web là nhạc bật; tắt rồi thì lần sau vẫn tắt. Âm lượng mặc định 30%, thanh kéo đi theo bình phương để mỗi đoạn kéo nghe nhỏ đi đều nhau (chỉ đúng 0 mới im), nhớ trong `localStorage` (`music`, `music-volume`).
- Player nằm ở layout chung (`MusicProvider` trong `App.tsx`), nên đổi trang hay đăng nhập không ngắt nhạc. Player ẩn, phím Tab và trình đọc màn hình bỏ qua nó.
- Lỗi thì nút ghi "Không phát được nhạc". Quyết định và lý do xem [decisions.md](decisions.md) mục 37 đến 41.

## Yêu cầu chung

- Điện thoại rộng 375px: menu xuống dưới màn hình, cột trạng thái cuộn ngang hoặc đổi thành danh sách.
- Có chế độ tối: nền navy, thẻ xanh đậm.
- Mỗi trang có đủ trạng thái đang tải, trống và lỗi.
- Dùng được bằng bàn phím, chữ đủ tương phản (WCAG AA), tôn trọng `prefers-reduced-motion`.
