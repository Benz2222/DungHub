# Deploy

Web đang chạy: https://dunghub-demo.onrender.com. App ở Render, database ở Neon, đều là gói miễn phí. Địa chỉ còn chữ "demo" vì tạo từ trước; đổi tên thì phải tạo service mới.

## Cập nhật bản mới

**Tự động:** mỗi lần push lên `main`, CI chạy đủ 3 job (backend, frontend, image). Đạt hết thì job `deploy` gọi Deploy Hook của Render, Render build lại theo đúng commit đó. Frontend nằm chung image nên cũng cập nhật. Một job hỏng thì không deploy, web giữ bản cũ. Từ lúc push tới lúc web có bản mới mất khoảng 15 đến 25 phút.

Cài một lần:

1. Render → service `dunghub-demo` → **Settings** → **Deploy Hook**, copy link (giữ bí mật, ai có link là deploy được).
2. GitHub → repo → **Settings → Secrets and variables → Actions → New repository secret**. Tên `RENDER_DEPLOY_HOOK`, dán link vào.
3. Render → **Settings → Auto-Deploy** chọn **Off**, để không bị deploy 2 lần.

Chưa có secret thì job `deploy` chỉ báo cảnh báo và bỏ qua.

**Bằng tay:** bấm **Manual Deploy → Deploy latest commit** trên Render.

App tự chạy migration khi khởi động. Deploy xong thì mở `/health`, phải thấy `Healthy`. Trình duyệt luôn hỏi lại `index.html` nên tải lại trang là thấy bản mới.

## Tạo lại từ đầu

1. Vào [neon.com](https://neon.com), tạo project PostgreSQL ở Singapore (đã chạy được trên 17 và 18). Bấm **Connect**, tắt **Connection pooling**, chọn dạng **.NET**, copy chuỗi kết nối.
2. Mở https://render.com/deploy?repo=https://github.com/Benz2222/DungHub và đăng nhập.
3. Dán chuỗi đó vào ô `ConnectionStrings__Default`, rồi bấm nút tạo. Không lưu chuỗi này vào repo.

Nơi khác cũng được, miễn là chạy Docker, có PostgreSQL 17 trở lên và HTTPS. Chỉ chạy một bản sao tại một thời điểm.

## Biến môi trường

| Biến | Giá trị |
|---|---|
| `ConnectionStrings__Default` | bắt buộc |
| `ASPNETCORE_FORWARDEDHEADERS_ENABLED` | `true` khi đứng sau proxy HTTPS, để cookie có cờ `Secure` |
| `Ai__Provider` | không đặt hoặc `None` là tắt AI; `Gemini` để bật |
| `Ai__Gemini__ApiKey` | bắt buộc nếu bật Gemini |
| `Ai__Gemini__Model`, `Ai__Gemini__FallbackModel` | tùy chọn: model chính và model dùng khi model chính quá tải |
| `Email__Username`, `Email__Password` | Gmail và mật khẩu ứng dụng. Bật nhắc lịch, xác minh email và quên mật khẩu |
| `GitHub__Token` | tùy chọn, tăng giới hạn số lần hỏi GitHub |
| `Owner__Email`, `Owner__Password` | tùy chọn: tạo sẵn tài khoản chủ app, chỉ người này mở được `/hangfire` |

## Cần biết trước khi bật thêm

- **AI:** mọi người đăng ký đều dùng chung một key, mỗi người 20 lần mỗi ngày cho từng tính năng (`Ai__DailyLimit`).
- **Email:** lịch chỉ được nhắc tới địa chỉ đã xác minh. Tài khoản tạo trước khi bật email cũng phải xác minh, có sẵn ô nhập mã ở trang Hôm nay (bấm "Gửi lại mã").
- **App ngủ** sau 15 phút không có người vào, lần mở sau chờ khoảng một phút. Trong lúc ngủ, email nhắc không gửi; lời nhắc vẫn hiện khi mở app.
- **Quên mật khẩu:** chỉ dùng được khi đã bật email. Riêng tài khoản `Owner` lấy mật khẩu theo cấu hình mỗi lần khởi động.
- **Sao lưu:** dữ liệu là thật, nên `pg_dump` định kỳ và giữ file ngoài repo.
