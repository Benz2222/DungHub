using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DungHub.Api.Infrastructure;

/// <summary>Turns exceptions into ProblemDetails. Unexpected ones get a generic message; the details stay in the log.</summary>
public sealed class AppExceptionHandler(IProblemDetailsService problems, ILogger<AppExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is OperationCanceledException && httpContext.RequestAborted.IsCancellationRequested)
        {
            return true;
        }

        var (status, title) = exception switch
        {
            NotFoundException => (StatusCodes.Status404NotFound, "Không tìm thấy"),
            ConflictException => (StatusCodes.Status409Conflict, "Không thực hiện được"),
            InvalidInputException => (StatusCodes.Status400BadRequest, "Dữ liệu chưa hợp lệ"),
            AiException { Failure: AiFailure.DailyLimit or AiFailure.ProviderLimit } => (StatusCodes.Status429TooManyRequests, "Hết lượt AI"),
            AiException => (StatusCodes.Status503ServiceUnavailable, "AI không trả lời được"),
            CommitSourceException => (StatusCodes.Status503ServiceUnavailable, "GitHub không trả lời được"),
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation or PostgresErrorCodes.ForeignKeyViolation } } =>
                (StatusCodes.Status409Conflict, "Dữ liệu vừa thay đổi"),
            _ => (StatusCodes.Status500InternalServerError, "Lỗi hệ thống"),
        };

        if (status == StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled exception");
        }

        var details = new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = exception switch
            {
                AppException => exception.Message,
                DbUpdateException when status == StatusCodes.Status409Conflict => "Dữ liệu này bị trùng hoặc vừa bị đổi. Tải lại trang rồi thử lại.",
                _ => "Có lỗi ngoài dự kiến. Thử lại sau.",
            },
        };
        if (exception is AiException ai)
        {
            details.Extensions["code"] = $"ai-{ai.Failure}";
        }

        httpContext.Response.StatusCode = status;
        return await problems.TryWriteAsync(new ProblemDetailsContext { HttpContext = httpContext, ProblemDetails = details, Exception = exception });
    }
}
