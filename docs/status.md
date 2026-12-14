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
| Chung | Điện thoại, nền tối, CI, deploy bằng Docker |

## A. Đang lỗi hoặc chưa ổn

| Mục | Vấn đề | Hướng làm |
|---|---|---|
| A1 | **AI lúc được lúc không.** Gemini miễn phí hay quá tải; có lần cả 4 tính năng đều lỗi | Đã viết phần tự chuyển sang model nhẹ hơn (commit `12406cb`). Cần bấm Manual Deploy trên Render rồi thử lại với Google thật |
| A2 | **Phỏng vấn thử bằng AI chưa chạy thành công lần nào** với Gemini thật. Chấm JD và đọc hóa đơn đã chạy đúng, mất khoảng 36 giây | Thử lại sau A1 |
| A3 | **Ghi nhanh ở Ví có thể chờ tới 1 phút** khi gặp tên món lạ, vì phải đợi AI đoán nhóm | Sau A1 còn chậm thì cho hiện form ngay, AI đoán nhóm sau |
| A4 | **Render không tự cập nhật** khi có code mới, phải bấm Manual Deploy | Nối Render với tài khoản GitHub, bật Auto-Deploy |
| A5 | Mở link mà không tick "Ghi nhớ" thì đăng xuất luôn **các tab khác** đang mở | Cố ý làm vậy để mở link là hỏi đăng nhập. Thấy phiền thì đổi |
| A6 | Một lần CI chạy image mất 14 phút, gần chạm giới hạn 15 phút. Chưa rõ nguyên nhân | Theo dõi; lặp lại thì tìm tiếp |

## B. Chưa có

| Mục | Thiếu gì | Cần gì để làm |
|---|---|---|
| B1 | **Quên mật khẩu** | Phải gửi được email (B2) |
| B2 | **Email nhắc lịch.** Code xong, có test với máy chủ giả, chưa gửi Gmail thật lần nào | Mật khẩu ứng dụng Gmail. Cần kiểm tra Render miễn phí có cho gửi SMTP không |
| B3 | **Xác minh email khi đăng ký.** Hiện ai cũng đăng ký được bằng email người khác | Nên làm trước khi bật B2 |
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

- [ ] Bấm Manual Deploy trên Render để có bản sửa AI (A1)
- [ ] Tạo tài khoản trên web, lưu mật khẩu, điền tên GitHub
- [ ] Thêm 4 chứng chỉ Coursera đã có ở trang Lộ trình, vì cần ngày cấp chính xác

## Gợi ý thứ tự

A1 và A2, rồi B4, B3, B2, B1. Phần còn lại tùy lúc dùng thấy cần.

Xem thêm: [plan.md](plan.md), [decisions.md](decisions.md), [deploy.md](deploy.md).
