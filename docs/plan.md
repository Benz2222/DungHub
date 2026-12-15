# Plan DungHub

Web app nhiều người dùng, mỗi người có dữ liệu riêng, gom vào một chỗ: lộ trình học, xin việc, lịch học và chi tiêu. AI chỉ hỗ trợ.

Đọc kèm: [architecture.md](architecture.md), [database.md](database.md), [ui-design.md](ui-design.md), bản vẽ [ui-mockup.html](ui-mockup.html).

**Trạng thái (14/12/2026): code xong cả 4 đợt, Dũng chưa dùng thử.** Mục còn trống là mục chưa kiểm tra được với dịch vụ thật hoặc chưa làm, lý do ghi ngay cạnh. Lỗi và việc còn lại nằm trong [status.md](status.md), các chỗ tự quyết trong [decisions.md](decisions.md).

## Đợt 1: khung dự án, Lộ trình, Xin việc

Cần có trước: Docker Desktop đang bật.

- [x] Solution .NET 3 lớp, project test, frontend Vite, PostgreSQL trong Docker
- [x] CI trên GitHub Actions: build và test cả backend lẫn frontend
- [x] Đăng ký, đăng nhập, đăng xuất (ban đầu chỉ một tài khoản; Dũng đổi thành ai cũng đăng ký được ngày 15/12/2026)
- [x] Khung giao diện: menu, 5 trang, dùng được trên điện thoại. Trang chưa làm ghi "Sắp có"
- [x] Lộ trình: nhập một lần từ `docs/roadmap-seed.md`, sau đó database là nguồn chính
- [x] Lộ trình: tick việc đã xong, % theo giai đoạn, thêm/sửa/xóa việc, lưu chứng chỉ (tên, nơi cấp, ngày, link)
- [x] Xin việc: thêm/sửa/xóa đơn, đổi trạng thái, ghi chú, dán JD, ngày hẹn phỏng vấn
- [x] Xin việc: tự ghi lịch sử mỗi lần đổi trạng thái
- [x] Hôm nay: việc chưa xong của giai đoạn hiện tại, số đơn đang chờ, phỏng vấn sắp tới

**Xong khi:** đăng nhập được; tick một việc và đổi trạng thái một đơn, tải lại trang vẫn còn; nhập lộ trình lần hai không bị trùng; chưa đăng nhập gọi API nhận 401; toàn bộ test đạt.

## Đợt 2: AI chấm JD, Lịch học, nhắc lịch

Cần có trước: API key Gemini (hoặc Ollama trên máy), mật khẩu ứng dụng Gmail.

- [ ] `IAiService` và hai bản cài đặt Gemini, Ollama; chọn bằng cấu hình *(Gemini đã chạy thật; chưa thử Ollama.)*
- [x] Lưu các phiên bản CV (dạng chữ), che số điện thoại và email trước khi gửi AI
- [x] Chấm JD so với CV: điểm 0–100, kỹ năng đã có, còn thiếu, gợi ý sửa *(Đã chạy với Gemini thật, nhưng gói miễn phí hay quá tải.)*
- [x] Giới hạn số lần gọi AI mỗi ngày; không gọi lại khi CV và JD không đổi
- [x] Lịch học: buổi học, lịch thi, deadline, phỏng vấn; xem theo ngày và tuần
- [x] Ngày phỏng vấn bên Xin việc tự hiện trong Lịch học
- [ ] Hangfire gửi email nhắc trước 1–2 ngày; mở app thấy cả lời nhắc bị lỡ khi app tắt *(Job chạy, test gửi một lần đạt, phần nhắc trong app đạt; chưa gửi qua Gmail thật.)*

**Xong khi:** dán JD ra điểm và kỹ năng thiếu; tắt AI thì các phần khác vẫn chạy; mỗi lời nhắc chỉ gửi một lần.

## Đợt 3: Ví sinh viên

- [x] Thêm/sửa/xóa khoản chi, nhóm chi tiêu, ngân sách tháng
- [x] Ghi nhanh: "cơm tấm 35k" thành tên, 35.000đ, nhóm Ăn uống. Đọc số tiền bằng code, AI chỉ đoán nhóm
- [x] Biểu đồ theo nhóm và theo tháng, cảnh báo khi dùng 80% và 100% ngân sách
- [x] Chụp hóa đơn, AI đọc ra số tiền và cửa hàng. Làm cuối, bỏ được nếu thiếu thời gian *(Đã chạy với Gemini thật, nhưng gói miễn phí hay quá tải.)*

**Xong khi:** "35k", "35.000", "1tr2" đều ra đúng số tiền; người dùng luôn xác nhận trước khi lưu.

## Đợt 4: Phỏng vấn thử, thống kê, deploy

Cần có trước: chọn nơi deploy và có tài khoản ở đó.

- [x] Ngân hàng câu hỏi phỏng vấn và câu trả lời
- [x] AI phỏng vấn thử theo JD, chấm và góp ý từng câu
- [x] Số commit từ GitHub API, tự tick LeetCode mỗi ngày
- [x] Build React chung vào image Docker của API, deploy: https://dunghub-demo.onrender.com
- [x] ~~Bản demo riêng chỉ có dữ liệu giả~~ Bỏ ngày 15/12/2026, thay bằng web thật: đăng ký, hồ sơ, đổi mật khẩu, xóa tài khoản
- [x] README tiếng Anh: ảnh chụp, kiến trúc, cách chạy

**Xong khi:** có link đưa vào CV được, người mới tự đăng ký dùng được và không thấy dữ liệu của người khác.

## Thêm theo yêu cầu của Dũng

- [x] Nhạc nền YouTube có nút bật/tắt và âm lượng (15/12/2026)
- [x] Tài khoản mới bắt đầu trống, tự tạo giai đoạn lộ trình; ô Luyện code chỉ hiện khi dùng GitHub hoặc LeetCode (15/12/2026)
- [x] Nút đổi biển ban ngày / ban đêm ở cả trang đăng nhập (15/12/2026)
- [x] Trang đăng nhập sống động theo `wireframes/00-dang-nhap-song-dong.html`: trời theo giờ, tàu theo đồng hồ, con vật có phản ứng, skin ảnh riêng chỉ chạy trên máy (15/12/2026)
- [x] Trang đăng nhập bản 2, kiểu tranh anime theo bản Dũng chốt: trời, biển, bờ, cát vẽ mềm; 3 buổi ngày, chiều tà, đêm; Pokemon và Poké Ball chỉ trên máy (15/12/2026)

## Không làm

App điện thoại riêng, tự lấy lịch từ FAP, tự lấy dữ liệu LeetCode, microservices, Redis, Kubernetes. Muốn thêm phải hỏi Dũng trước.

## Rủi ro đã biết

- **Nhắc lịch chỉ chạy khi app đang chạy.** Tắt máy, hoặc nơi deploy cho app "ngủ", thì email không gửi đúng giờ. Vì vậy phải có phần nhắc hiện khi mở app.
- **Gói AI miễn phí** có giới hạn lượt và có thể dùng dữ liệu gửi lên để cải thiện sản phẩm. Đã kiểm tra điều khoản Gemini ngày 14/12/2026: đúng là có dùng, và họ khuyên không gửi thông tin cá nhân. Vì vậy AI tắt sẵn.
