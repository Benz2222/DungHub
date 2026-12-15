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

## Trang đăng nhập (bản 2, đã chốt 15/12/2026)

Làm theo bản Dũng chốt: `private/00-dang-nhap-pokemon-v2.html` (file mẫu nằm trong `private/` nên không có trên GitHub; ảnh mẫu ở `private/anh-chup/`). Bản trước, [wireframes/00-dang-nhap-song-dong.html](wireframes/00-dang-nhap-song-dong.html), chỉ còn để tham khảo cách mở và đóng thẻ.

- **Kiểu tranh anime mềm, không viền đen.** Màu chuyển dần, bóng mờ, bọt sóng như ren.
- **Mở trang chỉ thấy bãi biển**, chưa có thẻ. Bấm "Đăng nhập" hoặc "Đăng ký" ở thanh trên thì thẻ nảy lên và con trỏ vào ô đầu tiên. Đóng bằng nút ×, phím Esc, bấm ra bãi biển, hoặc bấm lại nút đang sáng; đóng xong focus về nút vừa bấm. Link có `#dang-nhap` mở thẳng thẻ đăng nhập (dùng cho link xác nhận email, đặt lại mật khẩu).
- Trời: dải xanh, mây bông nhiều lớp trôi chậm, mặt trời có quầng sáng và 2 đốm lóa, hải âu trắng vỗ cánh bay ngang.
- Chân trời: đảo xa mờ, lớp sương nhẹ, 2 thuyền buồm nhấp nhô.
- Biển: xanh đậm ở chân trời sang ngọc lam gần bờ, vệt nắng lấp lánh dưới mặt trời, đốm sáng rải rác, 3 đường sóng ngang trôi, ánh sáng lăn tăn dưới nước (caustics).
- Bờ: 2 lớp sóng có mép bọt trắng như ren (SVG `feTurbulence` + `feDisplacementMap`), trượt lên rồi rút trong 8 giây, cát ướt sẫm lại khi nước lên.
- Cát: hạt cát (`feTurbulence`), cây dừa đung đưa, ô đỏ trắng, 2 vỏ sò, sao biển, bóng đổ mềm. Bóng lăn qua lại là quả Poké Ball (không có ảnh đó thì là bóng biển nhiều màu).
- Tàu khách trắng có khói chạy ngang chân trời, 1 lượt 180 giây, vị trí theo đồng hồ thật nên tải lại vẫn đúng chỗ.
- Thanh trên: logo bên trái; nút biển, nhạc và Đăng nhập / Đăng ký bên phải. Mỗi cụm là một **viên trắng mờ** (`backdrop-filter: blur`) để mây và nắng không che chữ.
- Thẻ trắng ở giữa, đè lên đường bờ. Máy tính: nhãn nằm bên trái ô nhập. Điện thoại: nhãn nằm trên ô, nút rộng hết thẻ, chữ trên nút không xuống dòng.
- "Tài khoản" là ô email. Giữ đủ chức năng: hiện mật khẩu, ghi nhớ, quên mật khẩu, đăng ký, xác nhận email.
- Điện thoại (375px): ẩn đảo xa, thuyền buồm, đốm lóa và bóng lăn; ảnh trên biển cũng ẩn. Giữ tàu, cây dừa, ô, Eevee và Pikachu. Ô dời lên phía trên bên phải, sao biển ra giữa bãi để không đè lên vỏ sò.
- Cảnh biển chỉ để trang trí: `aria-hidden`, phím Tab không vào được. Chỉ Pokemon nhận chuột. Bật giảm chuyển động thì mọi thứ đứng yên, tàu đậu giữa biển. Tab bị ẩn thì cảnh dừng.
- Cả cảnh là một lớp phủ toàn màn hình (`inset: 0`), từng thứ đặt riêng bằng `position: absolute`. Tên class đều bắt đầu bằng `bs-` để không đụng class khác.
- Code chia nhỏ trong `src/components/beach/`: `BeachScene` (ghép cảnh), `Sky`, `Horizon`, `Sea`, `Shore`, `Sand`, `Ship`, `SvgFilters` (bộ lọc và dải màu SVG dùng chung), `TimeOfDay` (chọn buổi), `Critter` (khung cho Pokemon: nhảy, bay tia), `PokemonSkins` (đặt ảnh theo `skins.json`). Form nằm trong `features/auth/`: `AuthCard`, `SignInForm`, `RegisterForm`, `PasswordInput`.

### Pokemon trên bãi biển

- Từ 15/12/2026 Dũng chọn cho Pokemon hiện cả trên GitHub và web thật. Đã biết rủi ro: ảnh có bản quyền, repo public, có thể bị yêu cầu gỡ. Cần gỡ thì xóa thư mục `frontend/src/assets/skins/`; cảnh vẫn chạy, bóng lăn trở lại thành bóng biển nhiều màu.
- Ảnh nằm trong `frontend/src/assets/skins/`: `squirtle.webp`, `mudkip.webp`, `eevee.webp`, `pikachu.webp` (nền trong suốt, nén còn khoảng 100 KB cả 4) và `pokeball.svg`. Vite gom vào bản build với tên có mã hash. Ảnh gốc PNG vẫn ở `private/pokemon/`.
- Vị trí ghi trong `skins.json` cùng thư mục. Ảnh mới bỏ vào thư mục mà chưa có dòng trong file sẽ tự đứng vào chỗ trống (xen kẽ nước và cát). Một dòng mẫu:
  `{ "file": "pikachu.webp", "name": "Pikachu", "where": "sand", "side": "right", "x": 4, "y": 3, "min": 180, "vw": 17, "width": 260, "phone": { "x": 1, "width": 150 } }`
  - `where`: `water` (nổi trên biển: nhấp nhô, có gợn sóng), `sand` (trên cát: có bóng, "thở" nhẹ) hoặc `ball` (thay bóng biển, chỉ lấy 1 quả).
  - `side` và `x`: cách mép trái hoặc phải bao nhiêu %. `y`: trên biển là số vh dưới đường chân trời, trên cát là số vh tính từ đáy.
  - Cỡ trên máy tính: `clamp(min px, vw, width px)`. `surf: true`: lướt qua lại. `phone`: chỗ và cỡ trên điện thoại; không có thì ẩn trên điện thoại.
- Rê chuột thì nhảy, bấm thì bay tia sét, tim xanh, ngôi sao. Đăng nhập sai hoặc thiếu ô thì lắc đầu, đúng thì nhảy mừng. Ban đêm ảnh chỉ tối nhẹ, có ánh trăng xanh viền quanh.

## Ngày và đêm

- Trời theo giờ thật: 5:00 đến 16:59 là ngày, 17:00 đến 18:59 là chiều tà, còn lại là đêm. Thêm `?gio=10`, `?gio=18` hoặc `?gio=21` vào link để xem thử.
  - **Chiều tà:** trời tím, hồng, cam, vàng; mặt trời to sát chân trời; vệt nắng vàng trên biển; mây hồng cam; đảo tím; cát cam ấm; bóng đổ dài ra.
  - **Đêm:** trời xanh đêm, sao nhấp nháy, trăng tròn có quầng, vệt trăng bạc trên biển, cửa sổ tàu sáng đèn, đom đóm quanh cây dừa và cái ô. Cảnh tối đi, nhưng Pokemon chỉ tối nhẹ.
- Buổi được gắn lên `<body>` thành class `beach-day`, `beach-dusk` hoặc `beach-night`. Màu cảnh biển là nhóm `--beach-*` trong `tokens.css`; chiều tà và đêm chỉ đổi giá trị các biến đó.
- Nút 3 trạng thái ở thanh trên trang đăng nhập và trong cụm nút của menu: "Biển theo giờ" → "Biển ban ngày" → "Biển ban đêm". Chọn ngày hoặc đêm thì máy nhớ; về "theo giờ" thì đi theo đồng hồ. Chiều tà chỉ có ở chế độ "Biển theo giờ". Đêm dùng giao diện tối cho cả app. Điện thoại chỉ hiện biểu tượng.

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
