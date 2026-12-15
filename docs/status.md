# Tình trạng DungHub

Ghi ngày 15/12/2026. Muốn làm tiếp thì nói số mục, ví dụ "làm mục B1".

- **Web:** https://dunghub-demo.onrender.com (app ở Render, database ở Neon)
- **Code:** https://github.com/Benz2222/DungHub
- **Trên máy:** http://localhost:5180, database riêng, không đồng bộ với web

## Đã xong

Đã thử trên web thật bằng tài khoản tạm, trừ chỗ có ghi chú.

| Phần | Chức năng |
|---|---|
| Tài khoản | Đăng ký, đăng nhập, ghi nhớ đăng nhập, sửa tên, đổi mật khẩu, xóa tài khoản. Mỗi người chỉ thấy dữ liệu của mình (có test tự động) |
| Hôm nay | Việc nên làm, lịch sắp tới, số đơn đang chờ, tiền đã chi, chuỗi ngày LeetCode, commit GitHub theo từng người, lời nhắc và nút ẩn |
| Lộ trình | 8 giai đoạn có sẵn, tick, thêm, sửa, xóa việc, % hoàn thành, chứng chỉ |
| Xin việc | Đơn theo trạng thái, lịch sử, ghi chú, JD, ngày phỏng vấn, nhiều phiên bản CV, ngân hàng câu hỏi |
| Lịch học | Buổi học, thi, deadline, phỏng vấn tự hiện theo đơn, nhắc trước 1–2 ngày trong app |
| Ví | Ghi nhanh, nhóm chi tiêu, ngân sách, cảnh báo 80% và 100%, biểu đồ |
| AI (Gemini) | Chấm JD, phỏng vấn thử và chấm câu trả lời, đọc hóa đơn, đoán nhóm chi tiêu |
| Chung | Điện thoại, nền tối, CI, deploy bằng Docker |

**Chưa đưa lên web** (đã thử trên máy ngày 15/12/2026): giao diện biển, sửa ghi nhanh (A3), xác minh email (B3), quên mật khẩu (B1).

**Chưa commit** (15/12/2026): trang đăng nhập bản 2, kiểu tranh anime (3 buổi ngày, chiều tà, đêm; tàu theo đồng hồ). Pokemon và Poké Ball chỉ chạy trên máy khi `npm run dev`, không lên GitHub hay web. 9 trang còn lại vẫn chưa có bản vẽ riêng.

## A. Đang lỗi hoặc chưa ổn

| Mục | Vấn đề | Hướng làm |
|---|---|---|
| A1 | **AI đôi khi vẫn lỗi** nếu cả hai model Gemini cùng quá tải. Lần thử 15/12 sau khi có model dự phòng: cả 4 tính năng đều chạy | Bấm lại sau ít phút. Hay gặp thì đổi model hoặc dùng gói trả phí |
| A3 | **Ghi nhanh ở Ví phải chờ AI hơn 20 giây.** Đã sửa và thử trên máy: form hiện ngay, AI điền nhóm sau. Web thật chưa có bản này | Push, bấm Manual Deploy, rồi thử lại với Gemini thật |
| A4 | **Render không tự cập nhật** khi có code mới (service tạo từ link repo nên không nhận tín hiệu từ GitHub) | CI đã có job `deploy` gọi Deploy Hook. Còn thiếu: Dũng thêm secret `RENDER_DEPLOY_HOOK` trên GitHub và tắt Auto-Deploy trên Render, xem [deploy.md](deploy.md) |
| A5 | Mở link mà không tick "Ghi nhớ" thì đăng xuất luôn **các tab khác** đang mở | Cố ý làm vậy để mở link là hỏi đăng nhập. Thấy phiền thì đổi |
| A6 | Một lần CI chạy image mất 14 phút, gần chạm giới hạn 15 phút. Chưa rõ nguyên nhân | Theo dõi; lặp lại thì tìm tiếp |

## B. Chưa có

| Mục | Thiếu gì | Cần gì để làm |
|---|---|---|
| B1 | **Quên mật khẩu.** Code và test xong, đang tắt vì chưa có email. Chưa gửi thư thật | Làm B2 |
| B2 | **Email nhắc lịch.** Code xong, có test với máy chủ giả, chưa gửi Gmail thật lần nào | Mật khẩu ứng dụng Gmail. Cần kiểm tra Render miễn phí có cho gửi SMTP không |
| B3 | **Xác minh email khi đăng ký.** Code và test xong, đang tắt vì chưa có email. Chưa gửi thư thật | Làm B2 |
| B4 | **Sao lưu tự động.** Mất database Neon là mất dữ liệu của mọi người | Chọn nơi lưu bản sao |
| B5 | **Thêm, sửa, xóa giai đoạn lộ trình.** Hiện chỉ sửa được từng việc; người mới nào cũng nhận lộ trình .NET của Dũng | Quyết định có cho tự tạo lộ trình không |
| B6 | Chuyển dữ liệu từ app trên máy lên web | Chỉ cần nếu đã nhập nhiều trên máy |

## C. Giới hạn đã biết

- **C1.** Server miễn phí ngủ sau 15 phút, lần mở sau chờ 30 giây đến 1 phút. Lúc ngủ thì việc chạy nền cũng dừng.
- **C2.** AI che email và số điện thoại, không che tên, địa chỉ, trường. Gemini miễn phí có thể dùng nội dung gửi lên.
- **C3.** Mọi người dùng chung một key Gemini, mỗi người 20 lần mỗi ngày cho từng tính năng. Đông người thì dễ hết lượt.
- **C4.** Đếm commit chỉ tính nhánh mặc định của repo công khai. Nhiều người dùng cùng lúc thì GitHub có thể từ chối bớt; thêm `GitHub__Token` để tăng giới hạn.
- **C5.** Chưa kiểm tra giới hạn số lần đăng nhập có tính đúng theo từng người trên Render không, hay mọi người bị tính chung một địa chỉ.
- **C6.** Địa chỉ web còn chữ "demo". Đổi thì phải tạo service mới.

## Việc Dũng tự làm

- [x] Bấm Manual Deploy trên Render để có bản sửa AI
- [ ] Tạo tài khoản trên web, lưu mật khẩu, điền tên GitHub
- [ ] Thêm 4 chứng chỉ Coursera đã có ở trang Lộ trình, vì cần ngày cấp chính xác

## Gợi ý thứ tự

Đưa bản mới lên web, rồi B2 (bật luôn B1 và B3), B4. Phần còn lại tùy lúc dùng thấy cần.

Xem thêm: [plan.md](plan.md), [decisions.md](decisions.md), [deploy.md](deploy.md).
