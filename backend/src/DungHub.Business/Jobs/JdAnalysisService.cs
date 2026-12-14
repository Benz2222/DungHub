using System.Security.Cryptography;
using System.Text;
using DungHub.Business.Ai;
using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Jobs;

public sealed class JdAnalysisService(IAppDbContext db, AiGateway ai)
{
    // Bump when the prompt changes so old results are not reused.
    private const string PromptVersion = "1";

    private const string Instructions = """
        Bạn là người tuyển dụng kỹ thuật. So sánh CV với mô tả công việc (JD) và trả về JSON đúng schema.
        - score: 0 đến 100, mức phù hợp của CV với JD cho vị trí được nêu.
        - matchedSkills: kỹ năng JD cần và CV có bằng chứng. missingSkills: kỹ năng JD cần mà CV chưa thể hiện.
        - suggestions: 3 đến 5 gợi ý cụ thể để sửa CV, bằng tiếng Việt. Không khuyên bịa kinh nghiệm.
        Tên kỹ năng viết ngắn gọn, ví dụ "PostgreSQL".
        """;

    private const string Schema = """
        {"type":"object","properties":{
          "score":{"type":"integer","minimum":0,"maximum":100},
          "matchedSkills":{"type":"array","items":{"type":"string"}},
          "missingSkills":{"type":"array","items":{"type":"string"}},
          "suggestions":{"type":"array","items":{"type":"string"}}},
         "required":["score","matchedSkills","missingSkills","suggestions"]}
        """;

    private sealed record AiResult(int Score, List<string> MatchedSkills, List<string> MissingSkills, List<string> Suggestions);

    public async Task<JdAnalysisDto> AnalyzeAsync(Guid applicationId, Guid? cvVersionId, CancellationToken ct)
    {
        var application = await db.JobApplications.AsNoTracking().FirstOrDefaultAsync(a => a.Id == applicationId, ct)
            ?? throw new NotFoundException("Không tìm thấy đơn ứng tuyển này.");
        if (application.JobDescription is null)
        {
            throw new InvalidInputException("Đơn này chưa có JD. Dán JD vào đơn rồi chấm lại.");
        }

        var cv = await db.CvVersions.FirstOrDefaultAsync(c => cvVersionId == null ? c.IsCurrent : c.Id == cvVersionId, ct)
            ?? throw new InvalidInputException("Chưa có CV. Thêm một bản CV dạng chữ rồi chấm lại.");

        var cvText = PersonalDataMasker.Mask(cv.ContentText);
        var jdText = PersonalDataMasker.Mask(application.JobDescription);
        var hash = Hash(PromptVersion, ai.Provider, ai.Model, application.Position, cvText, jdText);

        var existing = await db.JdAnalyses.Include(x => x.CvVersion)
            .FirstOrDefaultAsync(x => x.ApplicationId == applicationId && x.InputHash == hash, ct);
        if (existing is not null)
        {
            return ToDto(existing);
        }

        var result = await ai.AskAsync<AiResult>(
            AiFeature.JdAnalysis,
            Instructions,
            [new("VỊ TRÍ", application.Position), new("CV", cvText), new("JD", jdText)],
            Schema,
            r => r.Score is >= 0 and <= 100 && r.MatchedSkills is not null && r.MissingSkills is not null && r.Suggestions is not null,
            ct);

        var analysis = new JdAnalysis
        {
            ApplicationId = applicationId,
            CvVersionId = cv.Id,
            CvVersion = cv,
            Score = result.Score,
            MatchedSkills = Clean(result.MatchedSkills, 30, 80),
            MissingSkills = Clean(result.MissingSkills, 30, 80),
            Suggestions = Clean(result.Suggestions, 8, 500),
            InputHash = hash,
            Provider = ai.Provider,
            Model = ai.Model,
        };
        db.JdAnalyses.Add(analysis);
        await db.SaveChangesAsync(ct);
        return ToDto(analysis);
    }

    public static JdAnalysisDto ToDto(JdAnalysis x) => new(
        x.Id, x.CvVersionId, x.CvVersion?.Name ?? "", x.Score,
        x.MatchedSkills, x.MissingSkills, x.Suggestions, x.Provider, x.Model, x.CreatedAt);

    private static List<string> Clean(List<string> values, int maxItems, int maxLength) =>
        [.. values.Where(v => !string.IsNullOrWhiteSpace(v)).Select(v => Common.Text.Truncate(v.Trim(), maxLength)).Distinct().Take(maxItems)];

    private static string Hash(params string[] parts) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(string.Join('\u001f', parts))));
}
