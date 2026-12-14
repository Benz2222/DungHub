using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Business.Interview;
using DungHub.Business.Jobs;
using DungHub.Business.Roadmap;
using DungHub.Business.Schedule;
using DungHub.Business.Wallet;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Demo;

/// <summary>Wipes the current (demo) user's rows and writes made-up data relative to today.</summary>
public sealed class DemoDataService(
    IAppDbContext db, RoadmapService roadmap, JobApplicationService jobs, CvService cvs,
    ScheduleService schedule, WalletService wallet, TimeProvider time)
{
    private const string Jd = """
        Tuyển Fresher Backend .NET. Yêu cầu: C#, ASP.NET Core, PostgreSQL hoặc SQL Server, REST API, Git.
        Ưu tiên: Docker, Kubernetes, Angular, Redis. Làm việc theo Scrum.
        """;

    public async Task ResetAsync(CancellationToken ct)
    {
        await ClearAsync(ct);

        var today = time.VietnamToday();
        var seed = RoadmapSeedParser.ParseEmbedded();

        // Start the sample roadmap ten days ago so the first phase is done and the second is running.
        var shift = today.AddDays(-10).DayNumber - seed[0].StartDate.DayNumber;
        await roadmap.ImportSeedAsync(
            [.. seed.Select((p, i) => p with
            {
                StartDate = p.StartDate.AddDays(shift),
                EndDate = p.EndDate.AddDays(shift),
                Tasks = [.. p.Tasks.Select((t, n) => t with { Completed = i == 0 || (i == 1 && n == 0) })],
            })], ct);

        DateTimeOffset At(int days, int hour, int minute = 0) => today.AddDays(days).StartOfVietnamDay().AddHours(hour).AddMinutes(minute);

        await cvs.SaveAsync(null, new SaveCvRequest(
            "CV mẫu, backend",
            "Nguyễn Văn Mẫu. Sinh viên Kỹ thuật phần mềm. Kỹ năng: C#, ASP.NET Core, EF Core, PostgreSQL, Docker, Git, REST API. Dự án: web quản lý thư viện, API đặt lịch khám.",
            IsCurrent: true), ct);

        await jobs.CreateAsync(new("Công ty A", "Backend .NET", ApplicationStatus.Applied, null, Jd, today.AddDays(-6), null, null), ct);
        await jobs.CreateAsync(new("Công ty B", "Backend .NET", ApplicationStatus.Interview, null, Jd, today.AddDays(-9), At(3, 14), "Phỏng vấn online, chuẩn bị giới thiệu dự án."), ct);
        await jobs.CreateAsync(new("Công ty C", "Java fresher", ApplicationStatus.Applied, null, null, today.AddDays(-2), null, null), ct);
        await jobs.CreateAsync(new("Công ty D", "Fullstack", ApplicationStatus.Rejected, null, null, today.AddDays(-20), null, "Thiếu kinh nghiệm Angular."), ct);
        await jobs.CreateAsync(new("Công ty E", "Fresher .NET", ApplicationStatus.Saved, null, Jd, null, null, null), ct);

        await schedule.SaveAsync(null, new("Học SWP391", ScheduleItemType.Class, At(1, 7, 30), At(1, 9, 50), "Phòng 301", []), ct);
        await schedule.SaveAsync(null, new("Nộp bài SWP391", ScheduleItemType.Deadline, At(2, 23, 59), null, null, [1]), ct);
        await schedule.SaveAsync(null, new("Thi PRN222", ScheduleItemType.Exam, At(6, 9), At(6, 10, 30), "Phòng 205", [1, 2]), ct);

        await wallet.EnsureDefaultCategoriesAsync(ct);
        var categories = await db.ExpenseCategories.ToDictionaryAsync(c => c.Name, c => c.Id, ct);
        var month = today.StartOfMonth();
        (string Title, string Category, long Amount)[] samples =
        [
            ("Cơm tấm", "Ăn uống", 35_000), ("Tiền phòng", "KTX", 400_000), ("Đổ xăng", "Đi lại", 60_000),
            ("Trà sữa", "Ăn uống", 45_000), ("Sách C#", "Học tập", 120_000), ("Vé xe về quê", "Đi lại", 100_000),
            ("Ăn lẩu với nhóm", "Ăn uống", 150_000), ("Xem phim", "Giải trí", 90_000),
        ];
        for (var back = 0; back < 6; back++)
        {
            var start = month.AddMonths(-back);
            foreach (var (sample, i) in samples.Select((s, i) => (s, i)))
            {
                var day = back == 0 ? start.AddDays(i * Math.Max(today.Day - 1, 0) / samples.Length) : start.AddDays(i * 3);
                db.Expenses.Add(new Expense
                {
                    Title = sample.Title,
                    CategoryId = categories[sample.Category],
                    Amount = sample.Amount + (sample.Amount / 10 * (back % 3)),
                    SpentOn = day,
                    Source = ExpenseSource.Manual,
                });
            }
        }

        db.Budgets.Add(new Budget { Month = month, Amount = 1_200_000 });
        db.Budgets.Add(new Budget { Month = month, CategoryId = categories["Ăn uống"], Amount = 500_000 });

        db.InterviewQuestions.AddRange(
            new InterviewQuestion { Topic = "C#", Question = "Interface khác abstract class ở điểm nào?", MyAnswer = "Interface là hợp đồng, một lớp cài được nhiều interface. Abstract class có thể giữ trạng thái và chỉ kế thừa được một." },
            new InterviewQuestion { Topic = "ASP.NET Core", Question = "Phân biệt Singleton, Scoped và Transient trong DI?" },
            new InterviewQuestion { Topic = "Database", Question = "Khi nào thêm index lại làm hệ thống chậm đi?" });

        db.DailyCodingStats.AddRange(Enumerable.Range(0, 10).Select(i => new DailyCodingStat
        {
            Date = today.AddDays(-i),
            CommitCount = (i * 3 % 5) + 1,
            LeetcodeDone = i is > 0 and < 5,
        }));
        await db.SaveChangesAsync(ct);
    }

    /// <summary>The sets are filtered to the current user, so other accounts are never touched. Children go with their parents.</summary>
    private async Task ClearAsync(CancellationToken ct)
    {
        await db.InterviewSessions.ExecuteDeleteAsync(ct);
        await db.InterviewQuestions.ExecuteDeleteAsync(ct);
        await db.ScheduleItems.ExecuteDeleteAsync(ct);
        await db.JobApplications.ExecuteDeleteAsync(ct);
        await db.CvVersions.ExecuteDeleteAsync(ct);
        await db.Certificates.ExecuteDeleteAsync(ct);
        await db.RoadmapPhases.ExecuteDeleteAsync(ct);
        await db.Budgets.ExecuteDeleteAsync(ct);
        await db.Expenses.ExecuteDeleteAsync(ct);
        await db.ExpenseCategories.ExecuteDeleteAsync(ct);
        await db.DailyCodingStats.ExecuteDeleteAsync(ct);
    }
}
