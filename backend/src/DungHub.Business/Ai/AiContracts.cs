namespace DungHub.Business.Ai;

public enum AiProvider
{
    None,
    Gemini,
    Ollama,

}

public enum AiFeature
{
    JdAnalysis,
    ExpenseCategory,
    Receipt,
    InterviewQuestions,
    InterviewFeedback,
}

/// <summary>A named block of data. Its text comes from outside, so it is never treated as instructions.</summary>
public sealed record AiInput(string Name, string Text);

public sealed record AiImage(string MediaType, byte[] Content);

public sealed record AiRequest(
    AiFeature Feature, string Instructions, IReadOnlyList<AiInput> Inputs, string JsonSchema, AiImage? Image);

public interface IAiService
{
    AiProvider Provider { get; }
    /// <summary>The model that gave the last answer; before the first answer, the model that will be asked.</summary>
    string Model { get; }

    /// <summary>Returns the raw JSON text. Throws <see cref="AiException"/> for every expected failure.</summary>
    Task<string> GenerateJsonAsync(AiRequest request, CancellationToken ct);
}

public enum AiFailure
{
    Disabled,
    DailyLimit,
    ProviderLimit,
    Timeout,
    Unavailable,

    /// <summary>The provider refused the request itself, usually because of the key. Trying again does not help.</summary>
    Rejected,
    InvalidAnswer,
}

public sealed class AiException(AiFailure failure, Exception? inner = null) : Common.AppException(Describe(failure), inner)
{
    public AiFailure Failure { get; } = failure;

    private static string Describe(AiFailure failure) => failure switch
    {
        AiFailure.Disabled => "AI đang tắt. Các phần khác vẫn dùng bình thường.",
        AiFailure.DailyLimit => "Đã hết lượt AI hôm nay. Thử lại vào ngày mai.",
        AiFailure.ProviderLimit => "Nhà cung cấp AI báo hết lượt. Thử lại sau ít phút.",
        AiFailure.Timeout => "AI trả lời quá lâu. Thử lại sau.",
        AiFailure.InvalidAnswer => "AI trả về kết quả không dùng được. Thử lại lần nữa.",
        AiFailure.Rejected => "Nhà cung cấp AI từ chối yêu cầu. Cần kiểm tra lại key hoặc tên model trong cấu hình.",
        _ => "AI đang quá tải hoặc không kết nối được. Thử lại sau ít phút.",
    };
}

public sealed class AiOptions
{
    public const string Section = "Ai";

    public AiProvider Provider { get; set; } = AiProvider.None;

    /// <summary>Calls per day for each feature.</summary>
    public int DailyLimit { get; set; } = 20;
    public int TimeoutSeconds { get; set; } = 60;
    public GeminiOptions Gemini { get; set; } = new();
    public OllamaOptions Ollama { get; set; } = new();
}

public sealed class GeminiOptions
{
    public string BaseUrl { get; set; } = "https://generativelanguage.googleapis.com";
    public string Model { get; set; } = "";
    
    /// <summary>Asked when the first model is overloaded or too slow. Empty means no second try.</summary>
    public string FallbackModel { get; set; } = "";
    public string ApiKey { get; set; } = "";
}

public sealed class OllamaOptions
{
    public string BaseUrl { get; set; } = "http://localhost:11434";
    public string Model { get; set; } = "";
}

/// <summary>How many AI calls were made for one feature on one Vietnam day.</summary>
public sealed class AiUsage : Common.Entity
{
    public AiFeature Feature { get; set; }
    public DateOnly UsedOn { get; set; }
    public int RequestCount { get; set; }
}
