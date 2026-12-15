# Các quyết định đã tự chọn

Dũng giao làm cả 4 đợt và tự quyết những chỗ cần duyệt. Đây là toàn bộ các chỗ đó, kèm lý do. Không đồng ý mục nào thì nói số mục, sửa lại được.

## Nên xem trước

1. **AI đang tắt** (`Ai:Provider = None`). Điều khoản gói miễn phí của Gemini ghi Google dùng nội dung gửi lên để cải thiện sản phẩm, người của họ có thể đọc, và khuyên không gửi thông tin cá nhân. App che email và số điện thoại, **không che tên, địa chỉ, trường học**. Muốn kín hẳn thì dùng Ollama chạy trên máy.
2. **4 chứng chỉ Coursera đã có chưa được nhập**, vì file lộ trình chỉ ghi tháng còn app cần ngày chính xác. Thêm tay ở trang Lộ trình.
3. **Deploy ở Render (app) và Neon (PostgreSQL).** Render miễn phí nhưng database của nó hết hạn sau 30 ngày nên dùng Neon. Đang chạy ở https://dunghub-demo.onrender.com. Neon dùng PostgreSQL 18, trên máy và CI dùng 17. Xem [deploy.md](deploy.md).
4. **CI có 3 job:** test backend, test frontend, và chạy thử image deploy tới khi `/health` đạt. Thêm job thứ 4 `deploy` từ 15/12/2026, xem mục 55.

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

12. **Ai cũng đăng ký được** (Dũng chọn ngày 15/12/2026, thay cho một tài khoản và bản demo). Tài khoản chủ app từ cấu hình `Owner` là tùy chọn; đổi mật khẩu ở cấu hình rồi khởi động lại là đổi theo.
13. Không cần đăng nhập chỉ có: đăng ký, đăng nhập, `/api/auth/csrf`, `/health` và file giao diện.
14. Sai mật khẩu 5 lần thì khóa 15 phút. Mỗi địa chỉ IP được thử đăng nhập 10 lần mỗi phút, đăng ký 20 lần mỗi 10 phút.
    - Mở link là hỏi đăng nhập lại, trừ khi tick "Ghi nhớ đăng nhập" (giữ 14 ngày). F5 thì vẫn ở trong app.
    - **Xác minh email không bắt buộc để dùng app.** Chưa xác minh thì chỉ không nhận email nhắc lịch, nên tài khoản cũ không bị khóa. Tài khoản `Owner` coi như đã xác minh.
    - Xác minh và quên mật khẩu dùng **mã 6 số** gửi qua email, không dùng link, vì link cần biết địa chỉ web và dễ bị giả mạo. Mã sống vài phút. Sai 5 lần thì khóa 15 phút, chung bộ đếm với sai mật khẩu.
    - Quên mật khẩu luôn trả lời giống nhau, dù email có tài khoản hay không. Riêng màn đăng ký vẫn báo "email đã có tài khoản" như trước.
    - Mỗi địa chỉ nhận tối đa 5 email mã mỗi 10 phút. Thư gửi sau khi đã trả lời trình duyệt; gửi lỗi thì người dùng bấm lấy mã mới.
    - Chưa cấu hình email thì hai chức năng này tự tắt và báo rõ.
    - Xóa tài khoản phải nhập lại mật khẩu, và xóa luôn mọi dữ liệu.

## Lộ trình và Hôm nay

15. Lộ trình nhập một lần khi tạo tài khoản. Người tự đăng ký thì tuần 1 bắt đầu từ ngày đăng ký; tài khoản `Owner` giữ ngày trong file. Việc đã xóa không tự quay lại.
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
26. Gemini quá tải, hết lượt hoặc quá 20 giây thì app tự hỏi lại bằng model nhẹ hơn. Không có AI mô phỏng. Chưa có key thì nút AI báo là đang tắt.
27. Phỏng vấn thử có 5 câu, tối đa 2 câu lấy từ ngân hàng của bạn. Điểm tổng kết tính bằng code, không hỏi AI.

## Ví

28. Chỉ gõ "35" thì app không đoán là 35 đồng hay 35 nghìn, mà yêu cầu gõ rõ.
29. Đoán nhóm theo thứ tự: khoản cũ cùng tên, từ khóa, rồi mới hỏi AI. Form hiện ngay, AI trả lời sau thì điền vào, không ghi đè nhóm bạn đã chọn. Riêng việc này hỏi model nhẹ trước cho nhanh.

## Commit GitHub

30. Số commit lấy từ API tìm kiếm của GitHub, nên chỉ tính nhánh mặc định; không có token thì chỉ thấy repo công khai.
31. Tên GitHub khai báo theo từng người trong mục Tài khoản, chỉ lưu khi GitHub nhận ra tên đó.

## Giao diện

32. Skill frontend-design chưa cài trong dự án, nên đọc hướng dẫn của nó từ bộ plugin có sẵn trên máy. Giữ đủ phần "Phải giữ". Ngày 15/12/2026 làm lại theo chủ đề biển, xem [ui-design.md](ui-design.md).
    - Dũng muốn có Pokemon. Repo và web công khai nên không dùng hình có bản quyền; thay bằng 5 con vật biển tự vẽ.
    - Thanh 12 tuần ở trang Hôm nay chuyển xuống dưới, để việc cần làm hiện sớm hơn.
33. Chữ của mục menu đang chọn đổi sang navy đậm `#021a33` để đủ tương phản.

## Đã làm trên máy

34. Bật Docker Desktop (nó tự bật theo container `digitalvault-db-1` có sẵn, không ai đụng tới).
35. Tạo `.env` và user-secrets `dunghub-local` với mật khẩu ngẫu nhiên.
36. Chạy `git init`. Commit bằng email ẩn của GitHub (chỉ đặt trong repo này) để không lộ Gmail.

## Nhạc nền (15/12/2026, Dũng yêu cầu)

37. Nhạc là đoạn 5:48 đến 8:50 của video YouTube `e58VvFouyoY`, phát qua YouTube IFrame Player API từ `youtube-nocookie.com`. Không tải file nhạc về, không có mp3 trong repo.
38. Mở web là nhạc bật luôn (Dũng chọn, muốn thì tự tắt). Trình duyệt chặn tiếng khi người dùng chưa bấm gì, nên nếu bị chặn thì nhạc chạy ở lần bấm chuột hoặc gõ phím đầu tiên (trừ bấm vào chính nút nhạc). Đã tắt thì lần sau mở web không tải gì từ YouTube.
39. Content-Security-Policy mở thêm đúng 2 chỗ, và chỉ 2 chỗ này:
    - `script-src https://www.youtube.com`: script `iframe_api` và script player nó kéo theo đều nằm ở domain này.
    - `frame-src https://www.youtube-nocookie.com`: khung player, bản không đặt cookie theo dõi trước khi phát.
    - Không thêm `unsafe-inline` hay domain khác. Có test kiểm tra header này.
40. Lặp và nhỏ dần do app tự làm: cứ 0,2 giây xem tới đâu, nhỏ dần trong 5 giây cuối trước 8:50, tua về 5:48 rồi to dần trong 3 giây. Tab chạy nền làm đồng hồ chậm lại thì `end=530` của YouTube vẫn dừng đúng 8:50, app nghe sự kiện hết bài rồi phát lại từ 5:48.
41. Video bị xóa, bị chặn nhúng hoặc YouTube không tải được trong 15 giây thì nút ghi "Không phát được nhạc", bấm lại để thử. App vẫn chạy bình thường.
42. Player nhạc để cỡ 200×200 (trong suốt, nằm dưới mọi thứ ở góc trái dưới) chứ không phải 1×1, vì YouTube yêu cầu khung nhúng tối thiểu 200×200 và có thể không phát khi nhỏ hơn.
43. Thẻ đăng nhập không dùng hộp thoại modal: thanh trên vẫn bấm được để đổi form hoặc đóng thẻ, nên thẻ là `role="dialog"` thường, Esc và bấm ra ngoài do app tự xử lý.
44. Trang web (`index.html` và các đường dẫn của app) trả `Cache-Control: no-cache`, file trong `/assets` trả `max-age` 1 năm. Lý do: trước đây không có header này, trình duyệt giữ `index.html` cũ nên deploy xong Dũng vẫn thấy bản cũ (15/12/2026). File trong `/assets` có mã hash trong tên, bản mới là tên mới, nên giữ lâu không sao.

## Tài khoản mới và tùy chỉnh (15/12/2026, Dũng chọn)

45. Người tự đăng ký bắt đầu trống: không lộ trình, không chứng chỉ, không đơn, không lịch, không khoản chi. Lộ trình 12 tuần trong `roadmap-seed.md` là của Dũng, chỉ tài khoản Owner nhận. Giữ 6 nhóm chi tiêu mặc định vì đó giống cài đặt hơn là dữ liệu, và ghi nhanh cần có nhóm.
46. Vì lộ trình có thể trống nên thêm tạo, sửa, xóa giai đoạn (`POST/PUT/DELETE /api/roadmap/phases`). Không đổi schema. Giai đoạn xếp theo ngày bắt đầu, giai đoạn song song xếp cuối. Xóa giai đoạn thì xóa việc trong đó; chứng chỉ gắn với việc đó vẫn giữ, chỉ bỏ liên kết.
47. Ô "Luyện code" ở trang Hôm nay chỉ hiện khi người dùng đã nhập tên GitHub, đã có commit hoặc đã từng tick LeetCode. Không phải ai cũng luyện LeetCode.
48. Nút "Biển ban ngày / Biển ban đêm" có cả ở trang đăng nhập (trước chỉ có trong menu). Lựa chọn lưu trên máy; chưa chọn thì theo chế độ sáng/tối của máy. Đã đổi ở mục 50.
49. Thanh âm lượng đi theo bình phương (kéo 50% thì YouTube 25, 25% thì 6). Đã đo: YouTube đổi âm lượng thẳng thành biên độ (50 là 0,5), mà tai nghe theo tỉ lệ, nên để thẳng thì phần trên như kẹt và gần 0 tụt mất. Lần đầu thử căn bậc hai là sai chiều, làm 70% trên nghe như nhau. YouTube chỉ nhận số nguyên, nên đoạn thấp nhất phát ở mức 1; chỉ đúng 0 mới im.

## Trang đăng nhập sống động (15/12/2026, Dũng duyệt)

50. Trời theo giờ thật: 5:00 đến 16:59 là ngày, 17:00 đến 18:59 là chiều tà, còn lại là đêm. Nút ngày/đêm thành 3 trạng thái, bấm lần lượt: "Biển theo giờ" (mặc định), "Biển ban ngày", "Biển ban đêm". Chọn ngày hoặc đêm thì nhớ trên máy (`localStorage` `theme`), về "theo giờ" thì xóa. Đêm là giao diện tối của cả app; ngày và chiều tà là giao diện sáng. Thêm `?gio=18` vào link để xem thử một giờ. `public/theme.js` tính y như vậy trước khi vẽ trang để không bị nháy màu.
51. Tàu chạy 1 vòng 180 giây. Vị trí lấy từ đồng hồ (`animation-delay` âm bằng số giây đã trôi trong vòng hiện tại), nên tải lại trang tàu vẫn ở đúng chỗ, không cần lưu gì. Tab bị ẩn thì cảnh dừng và tàu được dựng lại theo đồng hồ khi quay lại.
52. Skin ảnh riêng (ví dụ ảnh Pokemon) chỉ chạy trên máy: ảnh có bản quyền nên **không được** lên GitHub, Docker hay bản deploy.
    - Ảnh và `skins.json` nằm trong `private/pokemon/` (đã bị `.gitignore` và `.dockerignore` bỏ qua). Không copy vào `public/`, `src/` hay `dist/`.
    - Plugin `local-skins` trong `vite.config.ts` có `apply: 'serve'` nên chỉ chạy khi `npm run dev`; nó trả danh sách ở `/__skins/list` và ảnh ở `/__skins/<tên file>` (chỉ nhận tên file trơn, không có `/` hay `..`).
    - Code vẽ skin chỉ được nạp sau `import.meta.env.DEV`, nên `vite build` bỏ hẳn nó. Đã kiểm tra: `dist` không có ảnh, không có chữ "pokemon"; image Docker cũng không có.
    - Không có `skins.json` thì hiện con vật tự vẽ. Có thì ảnh thay rùa, cá nóc, cua, bạch tuộc; cá voi và sao biển vẫn giữ.
53. Để `vite.config.ts` dùng được `node:fs`, thêm `@types/node` (chỉ cho dev) và tách tsconfig theo mẫu của Vite: `tsconfig.app.json` cho code app (không có kiểu Node), `tsconfig.node.json` cho `vite.config.ts`. Lệnh build đổi thành `tsc -b && vite build`.

## Trang đăng nhập bản 2, kiểu tranh (15/12/2026, Dũng duyệt)

54. Cảnh biển làm lại theo `private/00-dang-nhap-pokemon-v2.html` cho hợp với ảnh Pokemon: kiểu tranh mềm, không viền. Bỏ hết con vật tự vẽ (rùa, cá nóc, cá voi, cua, bạch tuộc, sao biển vẫy tay), lâu đài cát, khăn, diều, dấu chân. Bản build chỉ còn cảnh, không có con vật nào.
    - Buổi trong ngày gắn lên `<body>` (`beach-day`, `beach-dusk`, `beach-night`) theo yêu cầu; màu nằm trong nhóm `--beach-*` của `tokens.css`. Nhóm `--scene-*` và `[data-sky]` cũ đã xóa. `data-sky` trên `<html>` vẫn được đặt (theme.js và test dùng).
    - Vị trí mây, sao, đốm sáng, đom đóm lấy từ một dãy số cố định (`spread.ts`) thay vì `Math.random`, nên lần nào vẽ cũng giống nhau, dễ test và chụp màn hình.
    - Quả Poké Ball cũng là đồ có bản quyền nên nằm trong `private/pokemon/pokeball.svg` (`"where": "ball"` trong `skins.json`), không có trong code. Bản build dùng bóng biển nhiều màu.
    - Thanh âm lượng nhạc ở thanh trên bị kéo cao theo kiểu ô nhập chung; đã đặt riêng cao 24px và giữ viền focus.

## Tự deploy sau CI (15/12/2026, Dũng yêu cầu)

55. Mỗi push lên `main` qua đủ 3 job CI thì job `deploy` gọi Deploy Hook của Render (secret `RENDER_DEPLOY_HOOK`) kèm `ref` là commit vừa test, nên web chạy đúng bản đã qua CI. Không dùng Auto-Deploy của Render: service tạo từ link repo công khai nên Render không nhận tín hiệu push, và Auto-Deploy cũng không chờ CI. Chưa có secret thì job bỏ qua, không làm CI đỏ.

## Pokemon lên web (15/12/2026, Dũng quyết định)

56. Dũng bỏ yêu cầu "chỉ trên máy": Pokemon và Poké Ball hiện cả trên GitHub và web thật. Thay cho mục 52 và phần Poké Ball của mục 54.
    - Ảnh nén sang webp (gấp đôi cỡ lớn nhất trên màn hình, khoảng 100 KB cả 4) và để trong `frontend/src/assets/skins/` cùng `skins.json` và `pokeball.svg`. `import.meta.glob` gom mọi ảnh trong thư mục, nên thêm ảnh mới không cần sửa code.
    - Bỏ plugin `local-skins` trong `vite.config.ts` và việc nạp sau `import.meta.env.DEV`; máy và web dùng chung một cách nạp.
    - Rủi ro đã nói với Dũng: ảnh có bản quyền, repo public, có thể bị yêu cầu gỡ (DMCA). Gỡ thì xóa thư mục ảnh, cảnh vẫn chạy với bóng biển nhiều màu.
57. Dũng bỏ tàu khách và 2 thuyền buồm khỏi cảnh biển (15/12/2026). Xóa `Ship.tsx`, phần tính vị trí tàu theo đồng hồ trong `time.ts` và test của nó, cùng màu `--beach-ship-*`, `--beach-sail*`. Mục 51 không còn dùng.
