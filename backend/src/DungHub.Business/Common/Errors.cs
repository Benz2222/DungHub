namespace DungHub.Business.Common;

/// <summary>Expected failures. The API turns them into ProblemDetails; the message is shown to the user.</summary>
public abstract class AppException(string message, Exception? inner = null) : Exception(message, inner);

public sealed class NotFoundException(string message) : AppException(message);

public sealed class ConflictException(string message) : AppException(message);

public sealed class InvalidInputException(string message) : AppException(message);
