using DungHub.Business.Ai;
using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Wallet;

/// <summary>Turns a quick note or a receipt photo into a draft the user confirms. Code reads the money; AI only guesses the category.</summary>
public sealed class ExpenseDraftService(IAppDbContext db, AiGateway ai, TimeProvider time)
{
    public const int MaxImageBytes = 5 * 1024 * 1024;

    private static readonly (string Category, string[] Words)[] Keywords =
    [
        ("an uong", ["com", "pho", "bun", "mi", "banh", "tra sua", "tra da", "ca phe", "cafe", "an sang", "an trua", "an toi", "nuoc", "lau"]),
        ("ktx", ["ktx", "tien phong", "tien nha", "tien dien", "giat do"]),
        ("di lai", ["xang", "grab", "xe bus", "xe buyt", "gui xe", "ve xe", "taxi", "xe om"]),
        ("hoc tap", ["sach", "vo", "but", "hoc phi", "khoa hoc", "in tai lieu", "photo"]),
        ("giai tri", ["phim", "game", "karaoke", "steam", "netflix", "spotify"]),
    ];

    private const string CategorySchema = """
        {"type":"object","properties":{"category":{"type":"string"}},"required":["category"]}
        """;

    private const string ReceiptSchema = """
        {"type":"object","properties":{
          "merchant":{"type":"string"},
          "total":{"type":"integer"},
          "date":{"type":"string","description":"yyyy-MM-dd, chuỗi rỗng nếu không thấy"}},
         "required":["merchant","total","date"]}
        """;

    private sealed record CategoryName(Guid Id, string Name);

    private sealed record CategoryAnswer(string Category);

    private sealed record ReceiptAnswer(string Merchant, long Total, string? Date);

    public async Task<ExpenseDraftDto> FromTextAsync(string text, CancellationToken ct)
    {
        var parsed = MoneyParser.Parse(text)
            ?? throw new InvalidInputException("Không đọc được số tiền. Ghi như \"cơm tấm 35k\" hoặc \"sách 120.000\".");
        return new ExpenseDraftDto(
            parsed.Title, parsed.Amount, await FindKnownCategoryAsync(parsed.Title, ct), time.VietnamToday(), ExpenseSource.QuickEntry);
    }

    public async Task<ExpenseDraftDto> FromReceiptAsync(byte[] image, CancellationToken ct)
    {
        if (image.Length > MaxImageBytes)
        {
            throw new InvalidInputException("Ảnh lớn hơn 5 MB.");
        }

        // Trust the bytes, not the file name or the header the browser sent.
        var mediaType = DetectImage(image) ?? throw new InvalidInputException("Chỉ nhận ảnh JPEG, PNG hoặc WebP.");
        var answer = await ai.AskAsync<ReceiptAnswer>(
            AiFeature.Receipt,
            "Đọc hóa đơn trong ảnh. merchant là tên cửa hàng, total là tổng tiền phải trả bằng VND (số nguyên), date là ngày trên hóa đơn.",
            [],
            ReceiptSchema,
            r => r.Total is > 0 and <= MoneyParser.MaxAmount && r.Merchant is not null,
            ct,
            new AiImage(mediaType, image));

        var today = time.VietnamToday();
        var date = DateOnly.TryParseExact(answer.Date, "yyyy-MM-dd", out var parsed) && parsed <= today && parsed > today.AddYears(-1) ? parsed : today;
        var title = answer.Merchant.TrimToNull() is { } merchant ? Text.Truncate(merchant, 200) : "Hóa đơn";
        return new ExpenseDraftDto(title, answer.Total, await FindKnownCategoryAsync(title, ct), date, ExpenseSource.Receipt);
    }

    /// <summary>What the user chose last time, then keywords. Never waits for AI, so the draft shows up at once.</summary>
    private async Task<Guid?> FindKnownCategoryAsync(string title, CancellationToken ct)
    {
        var folded = Text.Fold(title);
        var recent = await db.Expenses.AsNoTracking().OrderByDescending(e => e.CreatedAt).Take(300)
            .Select(e => new { e.Title, e.CategoryId }).ToListAsync(ct);
        if (recent.FirstOrDefault(e => Text.Fold(e.Title) == folded) is { } same)
        {
            return same.CategoryId;
        }

        var categories = await ListCategoriesAsync(ct);
        var padded = $" {folded} ";
        foreach (var (name, words) in Keywords)
        {
            if (words.Any(w => padded.Contains($" {w} ", StringComparison.Ordinal)))
            {
                if (categories.FirstOrDefault(c => Text.Fold(c.Name) == name) is { } match)
                {
                    return match.Id;
                }
            }
        }

        return null;
    }

    /// <summary>Asked after the draft is on screen, when the code did not know the category. Null means the user picks.</summary>
    public async Task<CategoryGuessDto> GuessCategoryAsync(string title, CancellationToken ct)
    {
        var categories = await ListCategoriesAsync(ct);
        if (!ai.IsEnabled || categories.Count == 0)
        {
            return new CategoryGuessDto(null);
        }

        try
        {
            var answer = await ai.AskAsync<CategoryAnswer>(
                AiFeature.ExpenseCategory,
                "Chọn đúng một nhóm chi tiêu trong danh sách NHÓM cho khoản chi. Trả về nguyên văn tên nhóm.",
                [new("NHÓM", string.Join('\n', categories.Select(c => c.Name))), new("KHOẢN CHI", PersonalDataMasker.Mask(title))],
                CategorySchema,
                r => r.Category is not null,
                ct);
            return new CategoryGuessDto(categories.FirstOrDefault(c => Text.Fold(c.Name) == Text.Fold(answer.Category.Trim()))?.Id);
        }
        catch (AiException)
        {
            // The guess is a convenience; the user can still pick a category by hand.
            return new CategoryGuessDto(null);
        }
    }

    private Task<List<CategoryName>> ListCategoriesAsync(CancellationToken ct) =>
        db.ExpenseCategories.AsNoTracking().Select(c => new CategoryName(c.Id, c.Name)).ToListAsync(ct);

    private static string? DetectImage(ReadOnlySpan<byte> bytes) =>
        bytes.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]) ? "image/jpeg"
        : bytes.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) ? "image/png"
        : bytes.Length > 12 && bytes[..4].SequenceEqual("RIFF"u8) && bytes[8..12].SequenceEqual("WEBP"u8) ? "image/webp"
        : null;
}
