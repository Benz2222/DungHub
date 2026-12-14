# Thiết kế giao diện DungHub

Bản vẽ: mở [ui-mockup.html](ui-mockup.html) bằng trình duyệt. Đây là hướng thiết kế, không phải code để chép vào React.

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
| Nền trang | `#185FA5` |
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
| Hôm nay | 3 số liệu nhanh, việc nên làm, sắp tới, commit và LeetCode |
| Lộ trình | Thẻ từng giai đoạn, thanh tiến độ, danh sách tick |
| Xin việc | Cột theo trạng thái; mở đơn xem chi tiết, lịch sử, kết quả chấm JD |
| Lịch học | Danh sách theo ngày, nhãn màu theo loại |
| Ví | Đã chi so với ngân sách, chia theo nhóm, ô ghi nhanh |

## Yêu cầu chung

- Điện thoại rộng 375px: menu xuống dưới màn hình, cột trạng thái cuộn ngang hoặc đổi thành danh sách.
- Có chế độ tối: nền navy, thẻ xanh đậm.
- Mỗi trang có đủ trạng thái đang tải, trống và lỗi.
- Dùng được bằng bàn phím, chữ đủ tương phản (WCAG AA), tôn trọng `prefers-reduced-motion`.
