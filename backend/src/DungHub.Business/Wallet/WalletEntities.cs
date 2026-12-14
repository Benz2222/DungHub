using DungHub.Business.Common;

namespace DungHub.Business.Wallet;

public enum ExpenseSource
{
    Manual,
    QuickEntry,
    Receipt,
}

public sealed class ExpenseCategory : Entity
{
    public required string Name { get; set; }

    /// <summary>A colour role from the design system (orange, purple, green, yellow, blue, red), not a hex code.</summary>
    public required string Color { get; set; }
    public required string Icon { get; set; }
}

public sealed class Expense : Entity
{
    public Guid CategoryId { get; set; }
    public ExpenseCategory? Category { get; set; }
    public required string Title { get; set; }

    /// <summary>Whole VND.</summary>
    public long Amount { get; set; }
    public DateOnly SpentOn { get; set; }
    public ExpenseSource Source { get; set; }
}

public sealed class Budget : Entity
{
    /// <summary>Null is the budget for the whole month.</summary>
    public Guid? CategoryId { get; set; }

    /// <summary>First day of the month.</summary>
    public DateOnly Month { get; set; }
    public long Amount { get; set; }
}
