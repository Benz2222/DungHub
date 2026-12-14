using System.Text.Json;
using DungHub.Business.Ai;

namespace DungHub.Data.Ai;

/// <summary>Used when AI is switched off in configuration.</summary>
public sealed class DisabledAiService : IAiService
{
    public AiProvider Provider => AiProvider.None;
    public string Model => "";

    public Task<string> GenerateJsonAsync(AiRequest request, CancellationToken ct) => throw new AiException(AiFailure.Disabled);
}

/// <summary>Simple word matching dressed as an AI answer. The UI labels its results as simulated.</summary>
public sealed class DemoAiService : IAiService
{
    private static readonly string[] Skills =
        ["C#", "ASP.NET Core", "EF Core", "PostgreSQL", "SQL Server", "REST API", "Git", "Docker", "Kubernetes", "Redis", "Angular", "React", "Java", "Scrum", "CI/CD"];

    public AiProvider Provider => AiProvider.Demo;
    public string Model => "mô phỏng";

    public Task<string> GenerateJsonAsync(AiRequest request, CancellationToken ct)
    {
        object answer = request.Feature switch
        {
            AiFeature.JdAnalysis => Analyze(Input(request, "CV"), Input(request, "JD")),
            AiFeature.ExpenseCategory => new { category = "Khác" },
            AiFeature.Receipt => new { merchant = "Cửa hàng mẫu", total = 85_000, date = "" },
            AiFeature.InterviewQuestions => new
            {
                questions = new[]
                {
                    "Giới thiệu một dự án backend em đã làm và phần em phụ trách.",
                    "Trình bày vòng đời một request trong ASP.NET Core.",
                    "JWT và cookie đăng nhập khác nhau thế nào, khi nào dùng loại nào?",
                    "Làm sao tìm và sửa một truy vấn SQL chạy chậm?",
                    "Em viết test cho tầng nghiệp vụ như thế nào?",
                },
            },
            AiFeature.InterviewFeedback => Grade(Input(request, "TRẢ LỜI")),
            _ => throw new AiException(AiFailure.Unavailable),
        };
        return Task.FromResult(JsonSerializer.Serialize(answer, JsonSerializerOptions.Web));
    }

    private static string Input(AiRequest request, string name) => request.Inputs.FirstOrDefault(i => i.Name == name)?.Text ?? "";

    private static object Analyze(string cv, string jd)
    {
        var wanted = Skills.Where(s => jd.Contains(s, StringComparison.OrdinalIgnoreCase)).ToList();
        var matched = wanted.Where(s => cv.Contains(s, StringComparison.OrdinalIgnoreCase)).ToList();
        return new
        {
            score = wanted.Count == 0 ? 50 : matched.Count * 100 / wanted.Count,
            matchedSkills = matched,
            missingSkills = wanted.Except(matched),
            suggestions = new[] { "Đưa dự án dùng đúng công nghệ trong JD lên đầu CV.", "Ghi rõ phần việc bạn làm và kết quả đo được.", "Thêm link GitHub cho từng dự án." },
        };
    }

    private static object Grade(string answer) => new
    {
        score = Math.Clamp(30 + (answer.Length / 8), 30, 85),
        feedback = "Điểm mô phỏng, tính theo độ dài câu trả lời. Nên nêu khái niệm trước, rồi một ví dụ từ dự án của bạn.",
    };
}
