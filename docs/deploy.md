# Deploy

## Demo trên Render và Neon (miễn phí)

Đang chạy: https://dunghub-demo.onrender.com. Khi nhánh `main` có commit mới mà Render không tự cập nhật, vào service `dunghub-demo`, bấm **Manual Deploy → Deploy latest commit**. Cấu hình nằm sẵn trong [render.yaml](../render.yaml).

1. Vào [neon.com](https://neon.com), tạo project PostgreSQL ở Singapore (đã chạy được trên 17 và 18). Bấm **Connect**, tắt **Connection pooling**, chọn dạng **.NET**, copy chuỗi kết nối.
2. Mở https://render.com/deploy?repo=https://github.com/Benz2222/DungHub và đăng nhập.
3. Dán chuỗi đó vào ô `ConnectionStrings__Default`, rồi bấm nút tạo. Không lưu chuỗi này vào repo.
4. Chờ build xong, mở link `onrender.com` và kiểm tra có dải vàng "Bản demo".

App ngủ sau 15 phút không có người vào; lần mở sau chờ khoảng một phút.

## Nơi khác

Image chạy được ở bất kỳ nơi nào nhận Docker và có PostgreSQL 17. Chạy **hai bản tách nhau**: bản thật và bản demo, mỗi bản một database.

## Biến môi trường

| Biến | Bản thật | Bản demo |
|---|---|---|
| `ConnectionStrings__Default` | database thật | database demo, khác hẳn database thật |
| `Demo__Enabled` | `false` | `true` |
| `Owner__Email`, `Owner__Password` | bắt buộc, mật khẩu từ 10 ký tự | không cần |
| `Ai__Provider` | `None`, `Gemini` hoặc `Ollama` | `Demo` |
| `Ai__Gemini__ApiKey` | nếu dùng Gemini | không đặt |
| `Email__Username`, `Email__Password` | nếu muốn nhắc qua email | không đặt |
| `GitHub__Username`, `GitHub__Token` | tùy chọn | không đặt |
| `ASPNETCORE_FORWARDEDHEADERS_ENABLED` | `true` nếu đứng sau proxy HTTPS | như bên trái |

Biến cuối cần thiết để app biết trình duyệt đang dùng HTTPS (cookie mới có cờ `Secure`) và biết đúng địa chỉ IP khi giới hạn số lần đăng nhập. Chỉ bật khi app không mở cổng thẳng ra internet.

## Các bước

1. `docker build -t dunghub .`
2. Đẩy image lên nơi chạy, đặt biến như bảng trên, mở cổng 8080 qua HTTPS.
3. App tự chạy migration khi khởi động. Chỉ chạy một bản sao tại một thời điểm.
4. Mở `/health`, phải thấy `Healthy`.
5. Với bản demo: mở bằng cửa sổ ẩn danh và kiểm tra có dải vàng "Bản demo". Nhìn thấy dải này rồi mới đưa link vào CV.

Nơi nào cho app "ngủ" khi không có người dùng thì email nhắc sẽ không gửi đúng giờ. Bản thật nên đặt ở nơi luôn chạy; bản demo thì ngủ cũng được.

Sao lưu bản thật: `pg_dump` định kỳ, giữ file ngoài repo.
