# DungHub

Web app cá nhân của Dũng (sinh viên FPT, đang tìm việc fresher backend .NET): lộ trình học, xin việc, lịch học, chi tiêu, có AI hỗ trợ. Trả lời Dũng bằng tiếng Việt, ngắn gọn, dễ hiểu.

## Đọc trước khi làm

1. `docs/plan.md`: phạm vi từng đợt, checklist, tiêu chí xong
2. `docs/architecture.md`: các lớp, phụ thuộc, cổng, bảo mật
3. `docs/database.md`: bảng và ràng buộc
4. `docs/ui-design.md` và `docs/ui-mockup.html`: giao diện
5. `docs/wireframes/`: bản vẽ Dũng tự vẽ. Trang nào đã có bản vẽ thì bố cục theo bản vẽ, luật nằm trong `docs/wireframes/README.md`

## Cách làm việc

- Chỉ làm đợt Dũng yêu cầu. Xong một đợt thì dừng, không tự sang đợt sau.
- Làm từng mục trong checklist của đợt, test đạt rồi mới đánh dấu `[x]` trong `docs/plan.md`.
- Không thêm tính năng ngoài plan. Muốn đổi plan hoặc kiến trúc thì hỏi trước, được đồng ý thì sửa luôn file trong `docs/`.
- Chỉ commit hoặc push khi Dũng yêu cầu.
- Cuối mỗi đợt: chạy app, đưa link, đưa danh sách việc cần dùng thử, nói rõ test nào đạt, lỗi hay phần nào chưa kiểm tra. Giải thích ngắn các phần chính để Dũng ôn phỏng vấn.

## Quy tắc code

- Code, tên biến, commit bằng tiếng Anh. Chữ trên giao diện bằng tiếng Việt.
- Controller mỏng, nghiệp vụ nằm trong `DungHub.Business`. Không trả entity ra API.
- Mọi truy vấn lọc theo `UserId` của người đang đăng nhập.
- I/O dùng async và truyền `CancellationToken`. Lỗi trả về dạng ProblemDetails.
- Thời gian lấy từ `TimeProvider`, lưu UTC. Tiền VND là số nguyên.
- Đổi schema thì tạo migration mới, không sửa migration đã chạy.
- Frontend: TypeScript strict, không dùng `any`. Màu lấy từ biến CSS.
- Mỗi quy tắc nghiệp vụ có test. Integration test chạy với PostgreSQL thật qua Testcontainers.

## Bảo mật

- Không commit API key, mật khẩu, CV hay dữ liệu cá nhân thật. Đồ riêng để trong `private/`, thư mục này đã nằm trong `.gitignore`. Không đọc `private/` nếu Dũng không yêu cầu.
- Che số điện thoại và email trong CV trước khi gửi cho AI.
- Demo và test chỉ dùng dữ liệu giả.

## Giao diện

- Giữ các mục trong phần "Phải giữ" của `docs/ui-design.md`, nhất là nền xanh dương.
- Có skill UI trong `.claude/skills/` thì dùng khi làm frontend. Skill mâu thuẫn với "Phải giữ" thì theo "Phải giữ".
- Làm xong trang nào thì mở trình duyệt xem ở cỡ máy tính và cỡ 375px.

## Môi trường máy này

- Windows 11, PowerShell 5.1 (không có `&&`).
- .NET SDK 10.0.403 nằm ở `D:\DevTools\dotnet`. Lệnh `dotnet` mặc định trỏ tới `C:\Program Files\dotnet`, chỉ có SDK 8 và 9. Dùng `D:\DevTools\dotnet\dotnet.exe`, hoặc chạy trước trong terminal: `$env:DOTNET_ROOT='D:\DevTools\dotnet'; $env:Path="D:\DevTools\dotnet;$env:Path"`.
- Node.js 24. Docker Desktop phải đang bật trước khi chạy database hoặc integration test; nếu chưa bật thì nhắc Dũng.
