# Kiến trúc DungHub

Modular monolith: một ứng dụng, một database, chia module bên trong.

```mermaid
flowchart TD
  Web["Trình duyệt: React + TypeScript"] --> Api
  subgraph App["Một ứng dụng ASP.NET Core (.NET 10)"]
    Api["DungHub.Api: controller, đăng nhập, kiểm tra đầu vào"] --> Bll
    Jobs["Hangfire: việc chạy nền"] --> Bll
    Bll["DungHub.Business: Lộ trình, Xin việc, Phỏng vấn, Lịch học, Ví, Thống kê"] --> Dal
    Dal["DungHub.Data: EF Core, kết nối AI, GitHub, email"]
  end
  Dal --> Pg[("PostgreSQL 17")]
  Dal --> Ai["Gemini hoặc Ollama"]
  Dal --> Gh["GitHub API"]
  Dal --> Mail["Gmail SMTP"]
```

Mũi tên là luồng gọi lúc chạy.

## Cấu trúc thư mục

```
DungHub/
├── CLAUDE.md
├── docker-compose.yml          PostgreSQL; profile app chạy thêm image như bản deploy
├── Dockerfile                  React và API chung một image
├── scripts/setup-dev.ps1       tạo .env và user-secrets
├── backend/
│   ├── DungHub.slnx
│   ├── src/DungHub.Api/        controller, Program.cs, đăng ký job
│   ├── src/DungHub.Business/   entity, service, DTO, interface, quy tắc nghiệp vụ
│   ├── src/DungHub.Data/       DbContext, migration, AI, GitHub, email
│   └── tests/DungHub.Tests/    unit và integration
├── frontend/src/
│   ├── features/               auth, home, roadmap, jobs, interview, schedule, wallet
│   ├── components/             thành phần dùng chung
│   └── api/                    hàm gọi API
└── docs/
```

## Phụ thuộc giữa các project

- `Business` không tham chiếu `Api` hay `Data`. Nó khai báo interface (`IAppDbContext`, `IAiService`, `IEmailSender`...).
- `Data` tham chiếu `Business` và cài đặt các interface đó.
- `Business` dùng EF Core để viết truy vấn qua `IAppDbContext`, không có lớp repository riêng.
- `Api` tham chiếu cả hai để đăng ký DI. Controller chỉ gọi service của `Business`.

Cách này khác DigitalVault (ở đó BLL tham chiếu DAL). Lý do: thay AI hoặc email bằng bản giả khi test dễ hơn.

## Quyết định kỹ thuật

| Phần | Chọn | Lý do |
|---|---|---|
| Đăng nhập | ASP.NET Core Identity, cookie HttpOnly, SameSite, chống CSRF | Web và API cùng địa chỉ, không cần JWT |
| Job nền | Hangfire lưu trong PostgreSQL | Không cần thêm Redis |
| AI | Interface `IAiService`, tên model nằm trong cấu hình | Đổi nhà cung cấp không sửa code |
| Dữ liệu từ API | TanStack Query | Đỡ tự viết phần tải lại và cache |
| Test | xUnit, Testcontainers (PostgreSQL thật); Vitest cho frontend | Giống DigitalVault |
| Frontend khi phát triển | Vite proxy `/api` sang backend | Không cần CORS |
| Khi deploy | React build vào `wwwroot` của API | Một container, một địa chỉ |

## Cổng trên máy

| Dịch vụ | Cổng |
|---|---|
| PostgreSQL | **5434** (DigitalVault và FinPilot dùng 5432) |
| API | 5080 |
| Frontend (Vite) | 5180 |
| Image như bản deploy | 8080 |

## Bảo mật

- Mọi API cần đăng nhập, trừ đăng ký, đăng nhập, `/api/auth/csrf` và health check. Trang Hangfire chỉ mở cho chủ app trong cấu hình `Owner`.
- Mọi truy vấn lọc theo `UserId` của người đang đăng nhập, đặt một lần bằng global query filter trong `AppDbContext`.
- Giới hạn số lần thử đăng nhập và đăng ký.
- API key, mật khẩu để trong user-secrets hoặc biến môi trường.
- Nội dung JD, CV và hóa đơn là dữ liệu không tin cậy: không làm theo chỉ dẫn nằm trong đó, kết quả AI phải đúng cấu trúc JSON và được kiểm tra trước khi dùng.
- AI lỗi, hết lượt hoặc quá thời gian: báo rõ cho người dùng, các phần khác vẫn chạy.
