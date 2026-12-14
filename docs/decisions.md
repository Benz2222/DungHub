# Các quyết định đã tự chọn

Dũng giao làm cả 4 đợt và tự quyết những chỗ cần duyệt. Đây là toàn bộ các chỗ đó, kèm lý do. Không đồng ý mục nào thì nói số mục, sửa lại được.

## Nên xem trước

1. **AI đang tắt** (`Ai:Provider = None`). Điều khoản gói miễn phí của Gemini ghi Google dùng nội dung gửi lên để cải thiện sản phẩm, người của họ có thể đọc, và khuyên không gửi thông tin cá nhân. App che email và số điện thoại, **không che tên, địa chỉ, trường học**. Muốn kín hẳn thì dùng Ollama chạy trên máy.
2. **4 chứng chỉ Coursera đã có chưa được nhập**, vì file lộ trình chỉ ghi tháng còn app cần ngày chính xác. Thêm tay ở trang Lộ trình.
3. **Deploy chọn Render (app) và Neon (PostgreSQL), chỉ đưa bản demo lên.** Render miễn phí nhưng database của nó hết hạn sau 30 ngày nên dùng Neon. Đang chạy ở https://dunghub-demo.onrender.com. Neon dùng PostgreSQL 18, trên máy và CI dùng 17. Xem [deploy.md](deploy.md).
4. **CI có 3 job:** test backend, test frontend, và chạy thử image demo tới khi `/health` đạt.

## Phạm vi và kiến trúc

5. Làm liền 4 đợt thay vì dừng sau từng đợt. Vì chưa có database nào nên gộp thành một migration `InitialCreate`. Từ giờ đổi bảng thì thêm migration mới.
6. Vẫn là modular monolith 3 project. Đổi một điểm: **entity nằm ở `Business`, không ở `Data`**, và service dùng EF Core qua interface `IAppDbContext` thay vì viết repository cho từng bảng. Nhờ vậy `Business` vẫn không biết `Data`, mà không phải viết thêm một lớp chỉ để gọi lại EF Core. Đổi lại, `Business` phụ thuộc vào thư viện EF Core.
7. Lọc theo `UserId` đặt một lần trong `AppDbContext` (global query filter), không viết lại ở từng truy vấn, để không thể quên.
8. Không dùng MediatR, AutoMapper hay CQRS: app nhỏ, thêm vào chỉ khó đọc hơn.
9. Test chạy bằng xUnit v3 trên Microsoft.Testing.Platform, `global.json` có khai báo. Thư viện `Newtonsoft.Json` do Hangfire kéo theo được ép lên 13.0.4 vì bản cũ có lỗ hổng.
10. Dùng TypeScript 6.0, chưa lên 7, vì typescript-eslint chưa hỗ trợ.

## Database

11. Thêm cột so với bản thiết kế: `roadmap_phases.seed_key`, `roadmap_phases.is_parallel`, `schedule_items.reminder_days`, `interview_sessions.title`, `interview_answers.sort_order`. Thêm bảng của Identity và bảng giữ khóa mã hóa cookie.

## Đăng nhập và bảo mật

12. Email và mật khẩu chủ app lấy từ user-secrets, đó là nguồn chính: đổi ở đó rồi khởi động lại là đổi theo.
13. Không cần đăng nhập chỉ có: đăng nhập, vào demo, `/api/auth/info`, `/api/auth/csrf`, `/health` và file giao diện.
14. Sai mật khẩu 5 lần thì khóa 15 phút. Mỗi địa chỉ IP được thử 10 lần mỗi phút.

## Lộ trình và Hôm nay

15. Lộ trình nhập lúc khởi động, chỉ khi database chưa có giai đoạn nào. Việc đã xóa không tự quay lại.
16. Giai đoạn hiện tại tính theo ngày. Giai đoạn "song song" không bao giờ là hiện tại, chỉ hiện ở mục "Làm đều mỗi tuần".

## Xin việc

17. Bảng có 5 cột. Đơn "Đã rút" ẩn sau một nút. Trên điện thoại các cột xếp thành danh sách.
18. "Đơn đang chờ" = Đã nộp + Phỏng vấn. Chuyển sang Đã nộp mà chưa có ngày thì điền hôm nay.
19. Ngày phỏng vấn chỉ sửa bên Xin việc, Lịch học tự đổi theo. Đơn trượt hoặc đã rút thì lịch phỏng vấn biến mất.

## Lịch và nhắc

20. Nhắc trước 1 ngày, 2 ngày hoặc cả hai. Thi, deadline, phỏng vấn mặc định có nhắc; buổi học thì không.
21. Đánh dấu đã nhận việc trước rồi mới gửi email, nên hai job chạy cùng lúc không gửi trùng; gửi lỗi thì trả lại để thử sau. Mốc nhắc đã qua lúc tạo lịch thì bỏ.
22. Lời nhắc bị lỡ hiện trong app 7 ngày, hoặc đến khi bấm ẩn.
23. Giờ Việt Nam cố định +07:00.

## AI

24. Mỗi tính năng 20 lần gọi một ngày (`Ai:DailyLimit`). Chấm lại đúng CV, JD, vị trí và model cũ thì dùng kết quả đã lưu.
25. Che email và số điện thoại trong cả JD và câu trả lời phỏng vấn, không chỉ CV.
26. Có thêm chế độ `Demo`: kết quả mô phỏng, luôn ghi rõ là không phải AI thật.
27. Phỏng vấn thử có 5 câu, tối đa 2 câu lấy từ ngân hàng của bạn. Điểm tổng kết tính bằng code, không hỏi AI.

## Ví

28. Chỉ gõ "35" thì app không đoán là 35 đồng hay 35 nghìn, mà yêu cầu gõ rõ.
29. Đoán nhóm theo thứ tự: khoản cũ cùng tên, từ khóa, rồi mới hỏi AI.

## Commit và demo

30. Số commit lấy từ API tìm kiếm của GitHub, nên chỉ tính nhánh mặc định; không có token thì chỉ thấy repo công khai.
31. Demo chạy database riêng, vào không cần mật khẩu, mở từ link thì luôn bắt đầu ở trang đăng nhập (F5 thì giữ nguyên), đặt lại dữ liệu mỗi lần khởi động và lúc 3 giờ sáng. Demo từ chối chạy nếu cấu hình AI thật, và không mở trang Hangfire.

## Giao diện

32. Skill frontend-design chưa cài trong dự án, nên đọc hướng dẫn của nó từ bộ plugin có sẵn trên máy. Giữ đủ phần "Phải giữ". Phần tự chọn: nền xanh có ô như giấy vở, thước 12 tuần ở đầu trang, font Be Vietnam Pro.
33. Chữ của mục menu đang chọn đổi sang navy đậm `#021a33` để đủ tương phản.

## Đã làm trên máy

34. Bật Docker Desktop (nó tự bật theo container `digitalvault-db-1` có sẵn, không ai đụng tới).
35. Tạo `.env` và user-secrets `dunghub-local` với mật khẩu ngẫu nhiên.
36. Chạy `git init`. Commit bằng email ẩn của GitHub (chỉ đặt trong repo này) để không lộ Gmail.
