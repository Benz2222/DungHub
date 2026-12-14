using DungHub.Business.Ai;
using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Interview;

public sealed class MockInterviewService(IAppDbContext db, AiGateway ai, TimeProvider time)
{
    private const int QuestionCount = 5;
    private const int FromBank = 2;

    private const string QuestionsSchema = """
        {"type":"object","properties":{"questions":{"type":"array","items":{"type":"string"}}},"required":["questions"]}
        """;

    private const string FeedbackSchema = """
        {"type":"object","properties":{
          "score":{"type":"integer","minimum":0,"maximum":100},
          "feedback":{"type":"string"}},
         "required":["score","feedback"]}
        """;

    private sealed record QuestionsAnswer(List<string> Questions);

    private sealed record FeedbackAnswer(int Score, string Feedback);

    public async Task<IReadOnlyList<SessionSummaryDto>> ListAsync(CancellationToken ct)
    {
        var sessions = await db.InterviewSessions.AsNoTracking().Include(s => s.Answers)
            .OrderByDescending(s => s.StartedAt).Take(50).ToListAsync(ct);
        return [.. sessions.Select(s => new SessionSummaryDto(s.Id, s.Title, s.StartedAt, s.FinishedAt, Average(s)))];
    }

    public async Task<SessionDto> GetAsync(Guid id, CancellationToken ct) => ToDto(await FindAsync(id, ct));

    /// <summary>Five questions: up to two from the user's own bank, the rest written by AI for the job description.</summary>
    public async Task<SessionDto> StartAsync(Guid? applicationId, CancellationToken ct)
    {
        var application = applicationId is null
            ? null
            : await db.JobApplications.AsNoTracking().FirstOrDefaultAsync(a => a.Id == applicationId, ct)
                ?? throw new NotFoundException("Không tìm thấy đơn ứng tuyển này.");

        // Least practised first, so the whole bank gets its turn.
        var bank = await db.InterviewQuestions.AsNoTracking()
            .OrderBy(q => db.InterviewAnswers.Count(a => a.QuestionId == q.Id)).ThenBy(q => q.CreatedAt)
            .Take(FromBank).ToListAsync(ct);

        var needed = QuestionCount - bank.Count;
        var position = application?.Position ?? "Fresher Backend .NET";
        var answer = await ai.AskAsync<QuestionsAnswer>(
            AiFeature.InterviewQuestions,
            $"Bạn phỏng vấn ứng viên fresher. Viết đúng {needed} câu hỏi bằng tiếng Việt, bám sát vị trí và JD, từ dễ đến khó, không trùng danh sách ĐÃ CÓ. Mỗi câu chỉ hỏi một ý.",
            [
                new("VỊ TRÍ", position),
                new("JD", PersonalDataMasker.Mask(application?.JobDescription ?? "Không có JD, hỏi kiến thức backend .NET căn bản.")),
                new("ĐÃ CÓ", string.Join('\n', bank.Select(q => q.Question))),
            ],
            QuestionsSchema,
            r => r.Questions is not null && r.Questions.Count(q => !string.IsNullOrWhiteSpace(q)) >= needed,
            ct);

        var session = new InterviewSession
        {
            ApplicationId = applicationId,
            Title = application is null ? position : $"{application.Company}, {application.Position}",
            StartedAt = time.GetUtcNow(),
        };
        var generated = answer.Questions.Where(q => !string.IsNullOrWhiteSpace(q)).Take(needed)
            .Select(q => (Id: (Guid?)null, Text: Text.Truncate(q.Trim(), 1000)));
        session.Answers.AddRange(bank.Select(q => (Id: (Guid?)q.Id, Text: q.Question)).Concat(generated)
            .Select((q, i) => new InterviewAnswer { QuestionId = q.Id, QuestionText = q.Text, SortOrder = i }));
        db.InterviewSessions.Add(session);
        await db.SaveChangesAsync(ct);
        return ToDto(session);
    }

    public async Task<SessionDto> AnswerAsync(Guid sessionId, Guid answerId, string text, CancellationToken ct)
    {
        var session = await FindAsync(sessionId, ct);
        EnsureOpen(session);
        var item = session.Answers.FirstOrDefault(a => a.Id == answerId) ?? throw new NotFoundException("Không tìm thấy câu hỏi này.");

        var result = await ai.AskAsync<FeedbackAnswer>(
            AiFeature.InterviewFeedback,
            "Bạn chấm câu trả lời phỏng vấn của một fresher. score từ 0 đến 100. feedback 2 đến 4 câu tiếng Việt: điều đúng, điều thiếu hoặc sai, cách trả lời tốt hơn.",
            [new("CÂU HỎI", item.QuestionText), new("TRẢ LỜI", PersonalDataMasker.Mask(text))],
            FeedbackSchema,
            r => r.Score is >= 0 and <= 100 && !string.IsNullOrWhiteSpace(r.Feedback),
            ct);

        item.Answer = text.Trim();
        item.Score = result.Score;
        item.Feedback = Text.Truncate(result.Feedback.Trim(), 3000);
        await db.SaveChangesAsync(ct);
        return ToDto(session);
    }

    /// <summary>The summary is worked out by code, so finishing costs no AI call and works when AI is down.</summary>
    public async Task<SessionDto> FinishAsync(Guid id, CancellationToken ct)
    {
        var session = await FindAsync(id, ct);
        EnsureOpen(session);
        var scored = session.Answers.Where(a => a.Score is not null).OrderBy(a => a.Score).ToList();
        session.Summary = scored.Count == 0
            ? "Chưa trả lời câu nào."
            : $"Trả lời {scored.Count}/{session.Answers.Count} câu, trung bình {Average(session)}/100. Nên ôn lại: {scored[0].QuestionText}";
        session.FinishedAt = time.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return ToDto(session);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        db.InterviewSessions.Remove(await FindAsync(id, ct));
        await db.SaveChangesAsync(ct);
    }

    private static void EnsureOpen(InterviewSession session)
    {
        if (session.FinishedAt is not null)
        {
            throw new ConflictException("Buổi phỏng vấn thử này đã kết thúc.");
        }
    }

    private async Task<InterviewSession> FindAsync(Guid id, CancellationToken ct) =>
        await db.InterviewSessions.Include(s => s.Answers).FirstOrDefaultAsync(s => s.Id == id, ct)
        ?? throw new NotFoundException("Không tìm thấy buổi phỏng vấn thử này.");

    private static int? Average(InterviewSession session) =>
        session.Answers.Any(a => a.Score is not null) ? (int)Math.Round(session.Answers.Average(a => a.Score) ?? 0, MidpointRounding.AwayFromZero) : null;

    private static SessionDto ToDto(InterviewSession s) => new(
        s.Id, s.ApplicationId, s.Title, s.StartedAt, s.FinishedAt, s.Summary,
        [.. s.Answers.OrderBy(a => a.SortOrder).Select(a => new AnswerDto(a.Id, a.QuestionText, a.Answer, a.Score, a.Feedback))]);
}
