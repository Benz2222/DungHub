using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Business.Home;
using DungHub.Business.Interview;
using DungHub.Business.Jobs;
using DungHub.Business.Roadmap;
using DungHub.Business.Schedule;
using DungHub.Business.Wallet;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Tests.Integration;

public class ServiceTests(AppFixture app)
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static SaveApplicationRequest Job(
        string company = "Công ty A", ApplicationStatus status = ApplicationStatus.Saved, string? jd = null, DateTimeOffset? interviewAt = null) =>
        new(company, "Backend .NET", status, null, jd, null, interviewAt, null);

    private static SaveScheduleItemRequest Exam(DateTimeOffset startsAt, params int[] reminderDays) =>
        new("Thi PRN222", ScheduleItemType.Exam, startsAt, null, "Phòng 205", reminderDays);

    // Roadmap

    [Fact]
    public async Task Deleting_a_phase_keeps_the_certificate_of_its_task()
    {
        var user = await app.NewUserAsync();
        var phase = await user.Run<RoadmapService, RoadmapPhaseDto>(s => s.CreatePhaseAsync(new SavePhaseRequest("Chứng chỉ", new DateOnly(2026, 12, 15), new DateOnly(2026, 12, 21), false), Ct));
        var task = await user.Run<RoadmapService, RoadmapTaskDto>(s => s.CreateTaskAsync(new SaveTaskRequest(phase.Id, "Thi C#", null), Ct));
        await user.Run<RoadmapService, CertificateDto>(s => s.SaveCertificateAsync(null, new SaveCertificateRequest(task.Id, "C# (Basic)", "HackerRank", new DateOnly(2026, 12, 14), null), Ct));

        await user.Run<RoadmapService>(s => s.DeletePhaseAsync(phase.Id, Ct));

        var roadmap = await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct));
        Assert.Empty(roadmap.Phases);
        Assert.Null(Assert.Single(roadmap.Certificates).TaskId);
    }

    [Fact]
    public async Task Importing_the_roadmap_twice_adds_nothing_and_keeps_deleted_tasks_deleted()
    {
        var user = await app.NewUserAsync();
        var seed = RoadmapSeedParser.ParseEmbedded();

        Assert.True(await user.Run<RoadmapService, bool>(s => s.ImportSeedAsync(seed, null, Ct)));
        var first = await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct));
        await user.Run<RoadmapService>(s => s.DeleteTaskAsync(first.Phases[0].Tasks[0].Id, Ct));
        Assert.False(await user.Run<RoadmapService, bool>(s => s.ImportSeedAsync(seed, null, Ct)));

        var second = await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct));
        Assert.Equal(8, second.Phases.Count);
        Assert.Equal(7, second.Phases[0].TotalCount);
    }

    [Fact]
    public async Task Progress_counts_completed_tasks()
    {
        var user = await app.NewUserAsync();
        await user.Run<RoadmapService, bool>(s => s.ImportSeedAsync(RoadmapSeedParser.ParseEmbedded(), null, Ct));
        var tasks = (await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct))).Phases[0].Tasks;
        foreach (var task in tasks.Take(3))
        {
            await user.Run<RoadmapService, RoadmapTaskDto>(s => s.SetCompletionAsync(task.Id, true, Ct));
        }

        var phase = (await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct))).Phases[0];
        Assert.Equal((3, 8, 37), (phase.CompletedCount, phase.TotalCount, phase.Percent));

        await user.Run<RoadmapService, RoadmapTaskDto>(s => s.SetCompletionAsync(tasks[0].Id, false, Ct));
        Assert.Equal(2, (await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct))).Phases[0].CompletedCount);
    }

    [Fact]
    public async Task A_task_holds_one_certificate_and_deleting_the_task_keeps_the_certificate()
    {
        var user = await app.NewUserAsync();
        await user.Run<RoadmapService, bool>(s => s.ImportSeedAsync(RoadmapSeedParser.ParseEmbedded(), null, Ct));
        var task = (await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct))).Phases[0].Tasks[0];
        var request = new SaveCertificateRequest(task.Id, "C# (Basic)", "HackerRank", new DateOnly(2026, 12, 10), null);

        await user.Run<RoadmapService, CertificateDto>(s => s.SaveCertificateAsync(null, request, Ct));
        await Assert.ThrowsAsync<ConflictException>(() => user.Run<RoadmapService, CertificateDto>(s => s.SaveCertificateAsync(null, request, Ct)));
        await Assert.ThrowsAsync<InvalidInputException>(() => user.Run<RoadmapService, CertificateDto>(
            s => s.SaveCertificateAsync(null, request with { TaskId = null, IssuedOn = new DateOnly(2100, 1, 1) }, Ct)));

        await user.Run<RoadmapService>(s => s.DeleteTaskAsync(task.Id, Ct));
        Assert.Null(Assert.Single((await user.Run<RoadmapService, RoadmapDto>(s => s.GetAsync(Ct))).Certificates).TaskId);
    }

    // Job applications

    [Fact]
    public async Task Every_status_change_is_logged_once()
    {
        var user = await app.NewUserAsync();
        var job = await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.CreateAsync(Job(), Ct));
        Assert.Null(job.AppliedOn);

        foreach (var status in new[] { ApplicationStatus.Applied, ApplicationStatus.Applied, ApplicationStatus.Offer, ApplicationStatus.Applied })
        {
            job = await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.ChangeStatusAsync(job.Id, status, Ct));
        }

        (ApplicationStatus? From, ApplicationStatus To)[] expected =
        [
            (null, ApplicationStatus.Saved),
            (ApplicationStatus.Saved, ApplicationStatus.Applied),
            (ApplicationStatus.Applied, ApplicationStatus.Offer),
            (ApplicationStatus.Offer, ApplicationStatus.Applied),
        ];
        Assert.Equal(expected, job.Events.Select(e => (e.FromStatus, e.ToStatus)).Reverse());
        Assert.Equal(app.Time.VietnamToday(), job.AppliedOn);
    }

    [Fact]
    public async Task Users_cannot_reach_each_others_data()
    {
        var owner = await app.NewUserAsync();
        var job = await owner.Run<JobApplicationService, ApplicationDetailDto>(s => s.CreateAsync(Job(), Ct));
        var stranger = await app.NewUserAsync();

        Assert.Empty(await stranger.Run<JobApplicationService, IReadOnlyList<ApplicationSummaryDto>>(s => s.ListAsync(Ct)));
        await Assert.ThrowsAsync<NotFoundException>(() => stranger.Run<JobApplicationService, ApplicationDetailDto>(s => s.GetAsync(job.Id, Ct)));
        await Assert.ThrowsAsync<NotFoundException>(() => stranger.Run<JobApplicationService>(s => s.DeleteAsync(job.Id, Ct)));
        await Assert.ThrowsAsync<NotFoundException>(() => stranger.Run<MockInterviewService, SessionDto>(s => s.StartAsync(job.Id, Ct)));
        Assert.Single(await owner.Run<JobApplicationService, IReadOnlyList<ApplicationSummaryDto>>(s => s.ListAsync(Ct)));
    }

    [Fact]
    public async Task Interview_date_drives_one_schedule_item()
    {
        var user = await app.NewUserAsync();
        var today = app.Time.VietnamToday();
        Task<IReadOnlyList<ScheduleItemDto>> Items() =>
            user.Run<ScheduleService, IReadOnlyList<ScheduleItemDto>>(s => s.ListAsync(today, today.AddDays(30), Ct));

        var at = app.Time.GetUtcNow().AddDays(5);
        var job = await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.CreateAsync(Job(status: ApplicationStatus.Interview, interviewAt: at), Ct));
        var item = Assert.Single(await Items());
        Assert.Equal((ScheduleItemType.Interview, at, (Guid?)job.Id), (item.Type, item.StartsAt, item.ApplicationId));

        await user.Run<JobApplicationService, ApplicationDetailDto>(
            s => s.UpdateAsync(job.Id, Job("Công ty Z", ApplicationStatus.Interview, interviewAt: at.AddDays(1)), Ct));
        var moved = Assert.Single(await Items());
        Assert.Equal((item.Id, "Phỏng vấn Công ty Z", at.AddDays(1)), (moved.Id, moved.Title, moved.StartsAt));
        await Assert.ThrowsAsync<ConflictException>(() => user.Run<ScheduleService>(s => s.DeleteAsync(moved.Id, Ct)));

        await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.ChangeStatusAsync(job.Id, ApplicationStatus.Rejected, Ct));
        Assert.Empty(await Items());
        await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.ChangeStatusAsync(job.Id, ApplicationStatus.Interview, Ct));
        Assert.Single(await Items());
        await user.Run<JobApplicationService>(s => s.DeleteAsync(job.Id, Ct));
        Assert.Empty(await Items());
    }

    // CV and JD analysis

    private const string CvText = "Nguyễn Văn Test, 0912345678, test@mail.example. Kỹ năng: C#, PostgreSQL, Docker, REST API.";
    private const string Analysis = """{"score":72,"matchedSkills":["C#"," C# "],"missingSkills":["Angular"],"suggestions":["Thêm link GitHub"]}""";

    private static Task<CvVersionDto> AddCv(TestUser user, string name = "CV 1", bool current = true) =>
        user.Run<CvService, CvVersionDto>(s => s.SaveAsync(null, new SaveCvRequest(name, CvText, current), Ct));

    [Fact]
    public async Task Analysis_masks_personal_data_and_is_not_repeated_for_the_same_input()
    {
        var user = await app.NewUserAsync();
        app.Ai.Answer = _ => Analysis;
        var cv = await AddCv(user);
        var job = await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.CreateAsync(Job(jd: "Cần C#, Angular. Liên hệ hr@corp.example"), Ct));
        Task<JdAnalysisDto> Analyze() => user.Run<JdAnalysisService, JdAnalysisDto>(s => s.AnalyzeAsync(job.Id, null, Ct));

        var first = await Analyze();
        Assert.Equal(72, first.Score);
        Assert.Equal(["C#"], first.MatchedSkills);
        Assert.Equal(first.Id, (await Analyze()).Id);

        var sent = string.Join(' ', Assert.Single(app.Ai.Requests).Inputs.Select(i => i.Text));
        Assert.DoesNotContain("0912345678", sent, StringComparison.Ordinal);
        Assert.DoesNotContain("@", sent, StringComparison.Ordinal);

        await user.Run<CvService, CvVersionDto>(s => s.SaveAsync(cv.Id, new SaveCvRequest("CV 1", CvText + " Angular.", true), Ct));
        Assert.NotEqual(first.Id, (await Analyze()).Id);
        Assert.Equal(2, app.Ai.Requests.Count);
        Assert.Equal(72, Assert.Single(await user.Run<JobApplicationService, IReadOnlyList<ApplicationSummaryDto>>(s => s.ListAsync(Ct))).LatestScore);
    }

    [Theory]
    [InlineData("not json")]
    [InlineData("""{"score":140,"matchedSkills":[],"missingSkills":[],"suggestions":[]}""")]
    [InlineData("""{"score":50}""")]
    public async Task A_malformed_ai_answer_is_rejected_and_not_saved(string answer)
    {
        var user = await app.NewUserAsync();
        app.Ai.Answer = _ => answer;
        await AddCv(user);
        var job = await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.CreateAsync(Job(jd: "Cần C#"), Ct));

        var error = await Assert.ThrowsAsync<AiException>(() => user.Run<JdAnalysisService, JdAnalysisDto>(s => s.AnalyzeAsync(job.Id, null, Ct)));
        Assert.Equal(AiFailure.InvalidAnswer, error.Failure);
        Assert.Empty((await user.Run<JobApplicationService, ApplicationDetailDto>(s => s.GetAsync(job.Id, Ct))).Analyses);
    }

    [Fact]
    public async Task Ai_calls_stop_at_the_daily_limit_and_resume_the_next_day()
    {
        var user = await app.NewUserAsync();
        app.Ai.Answer = _ => "[]";
        Task<string[]> Ask() => user.Run<AiGateway, string[]>(g => g.AskAsync<string[]>(AiFeature.Receipt, "", [], "{}", _ => true, Ct));

        await Ask();
        await Ask();
        await Ask();
        Assert.Equal(AiFailure.DailyLimit, (await Assert.ThrowsAsync<AiException>(Ask)).Failure);
        Assert.Equal(3, app.Ai.Requests.Count);

        app.Time.Advance(TimeSpan.FromDays(1));
        await Ask();
    }

    [Fact]
    public async Task There_is_always_exactly_one_current_cv()
    {
        var user = await app.NewUserAsync();
        Task<IReadOnlyList<CvVersionDto>> Cvs() => user.Run<CvService, IReadOnlyList<CvVersionDto>>(s => s.ListAsync(Ct));

        await AddCv(user, "CV 1", current: false);
        var second = await AddCv(user, "CV 2");
        Assert.Equal("CV 2", Assert.Single(await Cvs(), c => c.IsCurrent).Name);
        await user.Run<CvService>(s => s.DeleteAsync(second.Id, Ct));
        Assert.Equal("CV 1", Assert.Single(await Cvs(), c => c.IsCurrent).Name);
    }

    // Schedule and reminders

    [Fact]
    public async Task A_reminder_is_emailed_once_even_when_workers_race()
    {
        var user = await app.NewUserAsync();
        var start = app.Time.GetUtcNow().AddDays(3);
        await user.Run<ScheduleService, ScheduleItemDto>(s => s.SaveAsync(null, Exam(start, 1, 2), Ct));
        Task<int> Dispatch() => user.Run<ReminderDispatcher, int>(d => d.DispatchAsync(user.Info, Ct));

        Assert.Equal(0, await Dispatch());
        app.Time.Advance(TimeSpan.FromDays(1));
        Assert.Equal(1, (await Task.WhenAll(Dispatch(), Dispatch(), Dispatch())).Sum());
        Assert.Equal(0, await Dispatch());
        app.Time.Advance(TimeSpan.FromDays(1));
        Assert.Equal(1, await Dispatch());

        Assert.Equal(2, app.Email.Sent.Count);
        Assert.Equal(user.Info.Email, app.Email.Sent[0].To);
        Assert.Contains("Thi PRN222", app.Email.Sent[0].Subject, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_failed_email_is_retried()
    {
        var user = await app.NewUserAsync();
        await user.Run<ScheduleService, ScheduleItemDto>(s => s.SaveAsync(null, Exam(app.Time.GetUtcNow().AddDays(2), 1), Ct));
        app.Time.Advance(TimeSpan.FromDays(1));
        Task<int> Dispatch() => user.Run<ReminderDispatcher, int>(d => d.DispatchAsync(user.Info, Ct));

        app.Email.Fails = true;
        Assert.Equal(0, await Dispatch());
        app.Email.Fails = false;
        Assert.Equal(1, await Dispatch());
    }

    [Fact]
    public async Task No_reminder_is_emailed_to_an_unconfirmed_address()
    {
        var user = await app.NewUserAsync();
        await user.Run<ScheduleService, ScheduleItemDto>(s => s.SaveAsync(null, Exam(app.Time.GetUtcNow().AddDays(2), 1), Ct));
        app.Time.Advance(TimeSpan.FromDays(1));

        Assert.Equal(0, await user.Run<ReminderDispatcher, int>(d => d.DispatchAsync(user.Info with { EmailConfirmed = false }, Ct)));
        Assert.Empty(app.Email.Sent);
        Assert.Single(await user.Run<ScheduleService, IReadOnlyList<DueReminderDto>>(s => s.DueRemindersAsync(Ct)));
    }

    [Fact]
    public async Task Reminders_missed_while_the_app_was_off_show_until_dismissed()
    {
        var user = await app.NewUserAsync();
        var item = await user.Run<ScheduleService, ScheduleItemDto>(s => s.SaveAsync(null, Exam(app.Time.GetUtcNow().AddDays(3), 1, 2), Ct));
        Task<IReadOnlyList<DueReminderDto>> Due() => user.Run<ScheduleService, IReadOnlyList<DueReminderDto>>(s => s.DueRemindersAsync(Ct));

        Assert.Empty(await Due());
        app.Time.Advance(TimeSpan.FromDays(4));
        Assert.True(Assert.Single(await Due()).IsPast);
        Assert.Equal(0, await user.Run<ReminderDispatcher, int>(d => d.DispatchAsync(user.Info, Ct)));

        await user.Run<ScheduleService>(s => s.DismissRemindersAsync(item.Id, Ct));
        Assert.Empty(await Due());
    }

    [Fact]
    public async Task Moving_an_item_moves_its_reminders()
    {
        var user = await app.NewUserAsync();
        var start = app.Time.GetUtcNow().AddDays(5);
        var item = await user.Run<ScheduleService, ScheduleItemDto>(s => s.SaveAsync(null, Exam(start, 1, 2), Ct));
        await user.Run<ScheduleService, ScheduleItemDto>(s => s.SaveAsync(item.Id, Exam(start.AddDays(1), 1), Ct));

        var times = await user.Run<IAppDbContext, List<DateTimeOffset>>(db => db.Reminders.Select(r => r.RemindAt).ToListAsync(Ct));
        Assert.Equal([start], times);
        await Assert.ThrowsAsync<InvalidInputException>(() => user.Run<ScheduleService, ScheduleItemDto>(s => s.SaveAsync(null, Exam(start, 5), Ct)));
    }

    // Wallet

    [Fact]
    public async Task Wallet_sums_the_month_by_category_and_warns()
    {
        var user = await app.NewUserAsync();
        await user.Run<WalletService>(s => s.EnsureDefaultCategoriesAsync(Ct));
        var wallet = await user.Run<WalletService, WalletDto>(s => s.GetAsync("2026-11", Ct));
        var food = wallet.Categories.Single(c => c.Name == "Ăn uống").Id;
        var bus = wallet.Categories.Single(c => c.Name == "Đi lại").Id;
        Task Add(Guid category, long amount, DateOnly day) => user.Run<WalletService, ExpenseDto>(
            s => s.SaveExpenseAsync(null, new SaveExpenseRequest(category, "Món", amount, day, ExpenseSource.Manual), Ct));

        await Add(food, 60_000, new(2026, 11, 1));
        await Add(food, 20_000, new(2026, 11, 30));
        await Add(bus, 15_000, new(2026, 11, 15));
        await Add(food, 999_000, new(2026, 12, 1));
        await Add(food, 7_000, new(2026, 10, 31));
        foreach (var (category, amount) in new[] { ((Guid?)null, 95_000L), (food, 50_000L), (food, 100_000L) })
        {
            await user.Run<WalletService>(s => s.SetBudgetAsync(new SetBudgetRequest(category, "2026-11", amount), Ct));
        }

        wallet = await user.Run<WalletService, WalletDto>(s => s.GetAsync("2026-11", Ct));
        Assert.Equal(new SpendingDto(null, 95_000, 95_000, 100, BudgetAlert.Over), wallet.Total);
        Assert.Equal(new SpendingDto(food, 80_000, 100_000, 80, BudgetAlert.Near), wallet.ByCategory[0]);
        Assert.Equal([0, 0, 0, 0, 7_000, 95_000], wallet.History.Select(h => h.Total));

        await user.Run<WalletService>(s => s.SetBudgetAsync(new SetBudgetRequest(null, "2026-11", null), Ct));
        Assert.Null((await user.Run<WalletService, WalletDto>(s => s.GetAsync("2026-11", Ct))).Total.Budget);
        await Assert.ThrowsAsync<ConflictException>(() => user.Run<WalletService>(s => s.DeleteCategoryAsync(food, Ct)));
    }

    [Fact]
    public async Task Quick_entry_drafts_without_saving_and_learns_from_history()
    {
        var user = await app.NewUserAsync();
        await user.Run<WalletService>(s => s.EnsureDefaultCategoriesAsync(Ct));
        var categories = (await user.Run<WalletService, WalletDto>(s => s.GetAsync(null, Ct))).Categories.ToDictionary(c => c.Name, c => c.Id);
        Task<ExpenseDraftDto> Draft(string text) => user.Run<ExpenseDraftService, ExpenseDraftDto>(s => s.FromTextAsync(text, Ct));

        // Known word: no AI call.
        var draft = await Draft("cơm tấm 35k");
        Assert.Equal(("Cơm tấm", 35_000L, (Guid?)categories["Ăn uống"]), (draft.Title, draft.Amount, draft.CategoryId));
        Assert.Empty(app.Ai.Requests);

        // Unknown word: the draft does not wait for AI, which is asked separately. An invented category is ignored.
        async Task<Guid?> Guess(string title) => (await user.Run<ExpenseDraftService, CategoryGuessDto>(s => s.GuessCategoryAsync(title, Ct))).CategoryId;
        Assert.Null((await Draft("bowling 90k")).CategoryId);
        Assert.Empty(app.Ai.Requests);
        app.Ai.Answer = _ => """{"category":"Giải trí"}""";
        Assert.Equal(categories["Giải trí"], await Guess("Bowling"));
        app.Ai.Answer = _ => """{"category":"Không tồn tại"}""";
        Assert.Null(await Guess("Bida"));

        // With AI off the amount still works, and a past choice is reused.
        app.Ai.Provider = AiProvider.None;
        Assert.Null(await Guess("Bida"));
        Assert.Null((await Draft("bida 50k")).CategoryId);
        Assert.Empty((await user.Run<WalletService, WalletDto>(s => s.GetAsync(null, Ct))).Expenses);
        await user.Run<WalletService, ExpenseDto>(s => s.SaveExpenseAsync(null, new(categories["Khác"], "Bida", 50_000, draft.SpentOn, ExpenseSource.QuickEntry), Ct));
        Assert.Equal(categories["Khác"], (await Draft("BIDA 60k")).CategoryId);
    }

    [Fact]
    public async Task Receipt_is_checked_before_and_after_the_ai()
    {
        var user = await app.NewUserAsync();
        await user.Run<WalletService>(s => s.EnsureDefaultCategoriesAsync(Ct));
        Task<ExpenseDraftDto> Read(byte[] image) => user.Run<ExpenseDraftService, ExpenseDraftDto>(s => s.FromReceiptAsync(image, Ct));
        byte[] jpeg = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3];

        await Assert.ThrowsAsync<InvalidInputException>(() => Read("<svg/>"u8.ToArray()));
        Assert.Empty(app.Ai.Requests);

        app.Ai.Answer = _ => """{"merchant":"Quán phở Test","total":85000,"date":"2099-01-01"}""";
        var draft = await Read(jpeg);
        Assert.Equal(("Quán phở Test", 85_000L, app.Time.VietnamToday()), (draft.Title, draft.Amount, draft.SpentOn));
        Assert.Equal("image/jpeg", app.Ai.Requests[0].Image?.MediaType);

        app.Ai.Answer = _ => """{"merchant":"X","total":-5,"date":""}""";
        await Assert.ThrowsAsync<AiException>(() => Read(jpeg));
    }

    // Mock interview

    [Fact]
    public async Task Mock_interview_mixes_the_bank_with_ai_questions_and_sums_up()
    {
        var user = await app.NewUserAsync();
        await user.Run<QuestionBankService, QuestionDto>(s => s.SaveAsync(null, new SaveQuestionRequest("C#", "Câu của em?", null), Ct));
        app.Ai.Answer = r => r.Feature == AiFeature.InterviewQuestions
            ? """{"questions":["Q1","Q2","Q3","Q4","Q5"]}"""
            : r.Inputs[1].Text == "tốt" ? """{"score":90,"feedback":"Nhận xét"}""" : """{"score":41,"feedback":"Nhận xét"}""";

        var session = await user.Run<MockInterviewService, SessionDto>(s => s.StartAsync(null, Ct));
        Assert.Equal(["Câu của em?", "Q1", "Q2", "Q3", "Q4"], session.Answers.Select(a => a.QuestionText));

        await user.Run<MockInterviewService, SessionDto>(s => s.AnswerAsync(session.Id, session.Answers[0].Id, "tốt", Ct));
        await user.Run<MockInterviewService, SessionDto>(s => s.AnswerAsync(session.Id, session.Answers[1].Id, "chưa tốt", Ct));
        var finished = await user.Run<MockInterviewService, SessionDto>(s => s.FinishAsync(session.Id, Ct));
        Assert.Equal("Trả lời 2/5 câu, trung bình 66/100. Nên ôn lại: Q1", finished.Summary);
        await Assert.ThrowsAsync<ConflictException>(() => user.Run<MockInterviewService, SessionDto>(s => s.AnswerAsync(session.Id, session.Answers[2].Id, "x", Ct)));
    }

    // Coding and home

    [Fact]
    public async Task Commits_are_counted_by_Vietnam_day_and_resyncing_does_not_double_them()
    {
        var user = await app.NewUserAsync();
        var monday = app.Time.VietnamToday().StartOfWeek().StartOfVietnamDay();
        app.Commits.Times.Clear();
        app.Commits.Times.AddRange([monday, monday.AddSeconds(1), monday.AddSeconds(-1)]);
        await user.Run<CodingStatsService, CodingDto>(s => s.SetLeetcodeAsync(true, Ct));
        await user.Run<CodingStatsService>(s => s.SyncCommitsAsync(Ct));
        await user.Run<CodingStatsService>(s => s.SyncCommitsAsync(Ct));

        Assert.Equal(new CodingDto(true, 2, true, 1), await user.Run<CodingStatsService, CodingDto>(s => s.GetAsync(Ct)));
    }
}
