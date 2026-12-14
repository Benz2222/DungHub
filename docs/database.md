# Database DungHub

PostgreSQL 17, EF Core migrations. Bốn đợt làm liền nhau nên gộp trong migration `InitialCreate`; từ nay đổi bảng thì thêm migration mới.

```mermaid
erDiagram
  ROADMAP_PHASES ||--o{ ROADMAP_TASKS : has
  ROADMAP_TASKS |o--o| CERTIFICATES : earns
  JOB_APPLICATIONS ||--o{ APPLICATION_EVENTS : logs
  JOB_APPLICATIONS ||--o{ JD_ANALYSES : scored_by
  CV_VERSIONS ||--o{ JD_ANALYSES : used_in
  JOB_APPLICATIONS |o--o{ INTERVIEW_SESSIONS : prepares
  INTERVIEW_SESSIONS ||--o{ INTERVIEW_ANSWERS : contains
  INTERVIEW_QUESTIONS |o--o{ INTERVIEW_ANSWERS : asked_in
  JOB_APPLICATIONS |o--o{ SCHEDULE_ITEMS : appears_in
  SCHEDULE_ITEMS ||--o{ REMINDERS : triggers
  EXPENSE_CATEGORIES ||--o{ EXPENSES : groups
  EXPENSE_CATEGORIES |o--o{ BUDGETS : limits
```

## Quy ước chung

- Khóa chính `uuid`. Mọi bảng nghiệp vụ có `user_id`, `created_at`, `updated_at`.
- Thời điểm lưu UTC (`timestamptz`), hiển thị theo `Asia/Ho_Chi_Minh`. Ngày không có giờ dùng `date`.
- Tiền VND lưu số nguyên (`bigint`), không dùng số thực.
- Trạng thái lưu dạng chữ, có ràng buộc giá trị hợp lệ.

## Các bảng

| Đợt | Bảng | Cột chính |
|---|---|---|
| 1 | `roadmap_phases` | title, start_date, end_date, sort_order, is_parallel, seed_key |
| 1 | `roadmap_tasks` | phase_id, title, link, completed_at, sort_order, seed_key |
| 1 | `certificates` | task_id (có thể trống), name, issuer, issued_on, credential_url |
| 1 | `job_applications` | company, position, status, job_url, job_description, applied_on, interview_at, note |
| 1 | `application_events` | application_id, from_status, to_status, occurred_at |
| 2 | `cv_versions` | name, content_text, is_current |
| 2 | `jd_analyses` | application_id, cv_version_id, score, matched_skills (jsonb), missing_skills (jsonb), suggestions (jsonb), input_hash, provider, model |
| 2 | `ai_usages` | feature, used_on, request_count |
| 2 | `schedule_items` | title, type, starts_at, ends_at, location, reminder_days, application_id (có thể trống) |
| 2 | `reminders` | schedule_item_id, remind_at, sent_at, dismissed_at |
| 3 | `expense_categories` | name, color, icon |
| 3 | `expenses` | category_id, title, amount, spent_on, source |
| 3 | `budgets` | category_id (trống là tổng), month, amount |
| 4 | `interview_questions` | topic, question, my_answer |
| 4 | `interview_sessions` | title, application_id (có thể trống), started_at, finished_at, summary |
| 4 | `interview_answers` | session_id, question_id (có thể trống), question_text, answer, score, feedback, sort_order |
| 4 | `daily_coding_stats` | date, commit_count, leetcode_done |

Ngoài ra có các bảng của ASP.NET Core Identity (`users` thêm `display_name`, `github_username`), `data_protection_keys` (giữ đăng nhập khi khởi động lại) và schema `hangfire`.

## Giá trị cố định

- Trạng thái đơn: `Saved`, `Applied`, `Interview`, `Offer`, `Rejected`, `Withdrawn`. Cho phép chuyển tự do vì người dùng có thể bấm nhầm; lần nào cũng ghi `application_events`.
- Loại lịch: `Class`, `Exam`, `Deadline`, `Interview`, `Other`.

## Ràng buộc cần có

- `roadmap_tasks (user_id, seed_key)` và `roadmap_phases (user_id, seed_key)` là duy nhất, để nhập lộ trình lần hai không bị trùng.
- `reminders (schedule_item_id, remind_at)` là duy nhất, để không gửi trùng.
- `budgets` duy nhất theo tháng và nhóm, kể cả khi `category_id` trống (`NULLS NOT DISTINCT`).
- `expenses.amount` lớn hơn 0; `jd_analyses.score` từ 0 đến 100.
- `daily_coding_stats (user_id, date)` và `ai_usages (user_id, feature, used_on)` là duy nhất.
