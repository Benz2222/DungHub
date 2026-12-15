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

Làm giống [wireframes/00-dang-nhap-song-dong.html](wireframes/00-dang-nhap-song-dong.html), Dũng đã duyệt. Bản phác gốc: `wireframes/00-dang-nhap.excalidraw`.

- **Mở trang chỉ thấy bãi biển**, chưa có thẻ. Bấm "Đăng nhập" hoặc "Đăng ký" ở thanh trên thì thẻ nảy lên và con trỏ vào ô đầu tiên. Đóng bằng nút ×, phím Esc, bấm ra bãi biển, hoặc bấm lại nút đang sáng; đóng xong focus về nút vừa bấm. Link có `#dang-nhap` mở thẳng thẻ đăng nhập (dùng cho link xác nhận email, đặt lại mật khẩu).
- Trời: mặt trời, mây, chim, diều. Biển: ánh lấp lánh, 2 đường sóng ngang. Bờ: 2 lớp sóng vỗ lên cát rồi rút, cát ướt sẫm lại. Cát: cây dừa, lâu đài cát có cờ bay, ô, khăn, bóng, vỏ sò, dấu chân, sao biển biết vẫy tay.
- Tàu nhỏ chạy ngang biển, 1 vòng 180 giây, vị trí theo đồng hồ thật nên tải lại vẫn đúng chỗ. Có khói, vệt nước, tối thì bật đèn.
- Con vật lấy từ `Creatures.tsx`: rùa và cá nóc ngồi phao trên biển, cá voi ở xa, cua ngồi phao trên cát, bạch tuộc dưới ô. Mỗi con chớp mắt một nhịp riêng; cá nóc phồng, rùa quay đầu, cá voi phun nước, cua bò ngang. Rê chuột thì nhảy, bấm thì bay tim và bong bóng. Đăng nhập sai thì cả bãi lắc đầu, đúng thì nhảy mừng.
- Thanh trên: logo bên trái; nút biển, nhạc và Đăng nhập / Đăng ký bên phải.
- Thẻ trắng ở giữa, đè lên đường bờ. Máy tính: nhãn nằm bên trái ô nhập. Điện thoại: nhãn nằm trên ô, nút rộng hết thẻ, chữ trên nút không xuống dòng.
- "Tài khoản" là ô email. Giữ đủ chức năng: hiện mật khẩu, ghi nhớ, quên mật khẩu, đăng ký, xác nhận email.
- Điện thoại chỉ giữ tàu, ô, cua và bạch tuộc (có skin thì là 2 con trên cát của skin).
- Cảnh biển chỉ để trang trí: `aria-hidden`, phím Tab không vào được. Chỉ con vật nhận chuột. Bật giảm chuyển động thì mọi thứ đứng yên. Tab bị ẩn thì cảnh dừng.
- Code chia nhỏ trong `src/components/beach/`: `BeachScene`, `SkyByTime`, `Ship`, `SandProps`, `Floaties`, `Critter` (khung chung cho mọi con vật), `PokemonSkins` (chỉ dev). Form nằm trong `features/auth/`: `AuthCard`, `SignInForm`, `RegisterForm`, `PasswordInput`.

### Skin ảnh riêng (chỉ trên máy)

- Dũng có bản dùng ảnh Pokemon (`private/00-dang-nhap-pokemon.html`). **Ảnh Pokemon có bản quyền**, nên không bao giờ lên GitHub, Docker hay bản deploy. Bản trên web luôn là con vật tự vẽ.
- Bỏ ảnh `.png` (nền trong suốt) vào `private/pokemon/` rồi tải lại trang khi đang chạy `npm run dev`. Ảnh chưa có dòng trong `skins.json` sẽ tự đứng vào chỗ trống (xen kẽ nước và cát). Muốn đặt chỗ thì thêm 1 dòng:
  `{ "file": "eevee.png", "name": "Eevee", "where": "sand", "side": "left", "x": 6, "y": 3, "width": 150, "phone": true }`
  - `where`: `water` (nổi trên biển, có gợn sóng) hoặc `sand` (ngồi trên cát, có bóng).
  - `side` và `x`: cách mép trái hoặc phải bao nhiêu %. `y`: trên biển là số vh dưới đường chân trời, trên cát là số vh tính từ đáy.
  - `width`: px trên máy tính. `surf: true`: lướt qua lại. `phone: true`: giữ trên điện thoại (nhỏ lại còn 62%).
- Chỉ chạy khi có cả `import.meta.env.DEV` và `private/pokemon/skins.json`. Không có file đó thì dùng con vật tự vẽ. Ảnh đi qua plugin của Vite dev server, không copy vào `frontend/`.
- Có skin thì ảnh thay rùa, cá nóc, cua, bạch tuộc; cá voi và sao biển vẫn giữ. Ảnh cũng nhảy, lắc đầu và bay tim như con vật tự vẽ.

## Ngày và đêm

- Trời theo giờ thật: 5:00 đến 16:59 là ngày, 17:00 đến 18:59 là chiều tà (trời cam, mặt trời xuống thấp), còn lại là đêm (sao, trăng, đèn tàu sáng). Thêm `?gio=18` vào link để xem thử. Màu từng buổi nằm trong `tokens.css`, nhóm `--scene-*` và `[data-sky]`.
- Nút 3 trạng thái ở thanh trên trang đăng nhập và trong cụm nút của menu: "Biển theo giờ" → "Biển ban ngày" → "Biển ban đêm". Chọn ngày hoặc đêm thì máy nhớ; về "theo giờ" thì đi theo đồng hồ. Đêm dùng giao diện tối cho cả app. Điện thoại chỉ hiện biểu tượng.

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
