using System.ComponentModel.DataAnnotations;

namespace DungHub.Business.Wallet;

public enum BudgetAlert
{
    None,
    Near,
    Over,
}

public sealed record CategoryDto(Guid Id, string Name, string Color, string Icon);

public sealed record ExpenseDto(Guid Id, Guid CategoryId, string Title, long Amount, DateOnly SpentOn, ExpenseSource Source);

/// <summary>CategoryId is null for the whole month.</summary>
public sealed record SpendingDto(Guid? CategoryId, long Spent, long? Budget, int? Percent, BudgetAlert Alert);

public sealed record MonthTotalDto(string Month, long Total);

public sealed record WalletDto(
    string Month, SpendingDto Total, IReadOnlyList<SpendingDto> ByCategory,
    IReadOnlyList<CategoryDto> Categories, IReadOnlyList<ExpenseDto> Expenses, IReadOnlyList<MonthTotalDto> History);

public sealed record SaveExpenseRequest(
    Guid CategoryId,
    [Required, StringLength(200)] string Title,
    [Range(1, MoneyParser.MaxAmount, ErrorMessage = "Số tiền phải lớn hơn 0.")] long Amount,
    DateOnly SpentOn,
    [EnumDataType(typeof(ExpenseSource))] ExpenseSource Source);

public sealed record SaveCategoryRequest(
    [Required, StringLength(60)] string Name,
    [Required, RegularExpression("^(orange|purple|green|yellow|blue|red)$")] string Color,
    [Required, RegularExpression("^(food|home|bus|book|game|other)$")] string Icon);

/// <summary>Amount null removes the budget.</summary>
public sealed record SetBudgetRequest(
    Guid? CategoryId,
    [Required, RegularExpression(@"^\d{4}-(0[1-9]|1[0-2])$")] string Month,
    [Range(1, MoneyParser.MaxAmount, ErrorMessage = "Ngân sách phải lớn hơn 0.")] long? Amount);

public sealed record QuickEntryRequest([Required, StringLength(200)] string Text);

/// <summary>A proposal. Nothing is saved until the user confirms it.</summary>
public sealed record ExpenseDraftDto(string Title, long Amount, Guid? CategoryId, DateOnly SpentOn, ExpenseSource Source);

public sealed record GuessCategoryRequest([Required, StringLength(200)] string Title);

public sealed record CategoryGuessDto(Guid? CategoryId);
