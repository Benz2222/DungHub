using System.Globalization;
using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Wallet;

public sealed class WalletService(IAppDbContext db, TimeProvider time)
{
    private const int HistoryMonths = 6;

    private static readonly (string Name, string Color, string Icon)[] Defaults =
    [
        ("Ăn uống", "orange", "food"),
        ("KTX", "purple", "home"),
        ("Đi lại", "green", "bus"),
        ("Học tập", "blue", "book"),
        ("Giải trí", "yellow", "game"),
        ("Khác", "red", "other"),
    ];

    public async Task EnsureDefaultCategoriesAsync(CancellationToken ct)
    {
        if (await db.ExpenseCategories.AnyAsync(ct))
        {
            return;
        }

        db.ExpenseCategories.AddRange(Defaults.Select(d => new ExpenseCategory { Name = d.Name, Color = d.Color, Icon = d.Icon }));
        await db.SaveChangesAsync(ct);
    }

    public async Task<WalletDto> GetAsync(string? month, CancellationToken ct)
    {
        var first = month is null ? time.VietnamToday().StartOfMonth() : ParseMonth(month);
        var next = first.AddMonths(1);
        var historyStart = first.AddMonths(1 - HistoryMonths);

        var categories = await db.ExpenseCategories.AsNoTracking().OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Color, c.Icon)).ToListAsync(ct);
        var expenses = await db.Expenses.AsNoTracking()
            .Where(e => e.SpentOn >= first && e.SpentOn < next)
            .OrderByDescending(e => e.SpentOn).ThenByDescending(e => e.CreatedAt)
            .Select(e => new ExpenseDto(e.Id, e.CategoryId, e.Title, e.Amount, e.SpentOn, e.Source)).ToListAsync(ct);
        var budgets = await db.Budgets.AsNoTracking().Where(b => b.Month == first).ToListAsync(ct);
        var totals = await db.Expenses.Where(e => e.SpentOn >= historyStart && e.SpentOn < next)
            .GroupBy(e => new { e.SpentOn.Year, e.SpentOn.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Total = g.Sum(e => e.Amount) }).ToListAsync(ct);

        SpendingDto Spending(Guid? categoryId) => Summarize(
            categoryId,
            expenses.Where(e => categoryId is null || e.CategoryId == categoryId).Sum(e => e.Amount),
            budgets.FirstOrDefault(b => b.CategoryId == categoryId)?.Amount);

        return new WalletDto(
            FormatMonth(first),
            Spending(null),
            [.. categories.Select(c => Spending(c.Id)).OrderByDescending(s => s.Spent)],
            categories,
            expenses,
            [.. Enumerable.Range(0, HistoryMonths).Select(historyStart.AddMonths).Select(m =>
                new MonthTotalDto(FormatMonth(m), totals.FirstOrDefault(t => t.Year == m.Year && t.Month == m.Month)?.Total ?? 0))]);
    }

    /// <summary>Warns from 80% of the budget, and again once 100% is reached.</summary>
    public static SpendingDto Summarize(Guid? categoryId, long spent, long? budget)
    {
        if (budget is not { } limit)
        {
            return new SpendingDto(categoryId, spent, null, null, BudgetAlert.None);
        }

        var alert = spent >= limit ? BudgetAlert.Over : spent * 10 >= limit * 8 ? BudgetAlert.Near : BudgetAlert.None;
        return new SpendingDto(categoryId, spent, limit, (int)Math.Min(spent * 100 / limit, int.MaxValue), alert);
    }

    public async Task<ExpenseDto> SaveExpenseAsync(Guid? id, SaveExpenseRequest request, CancellationToken ct)
    {
        await FindCategoryAsync(request.CategoryId, ct);
        Expense expense;
        if (id is null)
        {
            expense = new Expense { Title = request.Title, Source = request.Source };
            db.Expenses.Add(expense);
        }
        else
        {
            expense = await db.Expenses.FirstOrDefaultAsync(e => e.Id == id, ct) ?? throw new NotFoundException("Không tìm thấy khoản chi này.");
        }

        expense.CategoryId = request.CategoryId;
        expense.Title = request.Title.Trim();
        expense.Amount = request.Amount;
        expense.SpentOn = request.SpentOn;
        await db.SaveChangesAsync(ct);
        return new ExpenseDto(expense.Id, expense.CategoryId, expense.Title, expense.Amount, expense.SpentOn, expense.Source);
    }

    public async Task DeleteExpenseAsync(Guid id, CancellationToken ct)
    {
        if (await db.Expenses.Where(e => e.Id == id).ExecuteDeleteAsync(ct) == 0)
        {
            throw new NotFoundException("Không tìm thấy khoản chi này.");
        }
    }

    public async Task<CategoryDto> SaveCategoryAsync(Guid? id, SaveCategoryRequest request, CancellationToken ct)
    {
        var name = request.Name.Trim();
        if (await db.ExpenseCategories.AnyAsync(c => c.Name == name && c.Id != id, ct))
        {
            throw new ConflictException("Đã có nhóm chi tiêu tên này.");
        }

        ExpenseCategory category;
        if (id is null)
        {
            category = new ExpenseCategory { Name = name, Color = request.Color, Icon = request.Icon };
            db.ExpenseCategories.Add(category);
        }
        else
        {
            category = await FindCategoryAsync(id.Value, ct);
        }

        category.Name = name;
        category.Color = request.Color;
        category.Icon = request.Icon;
        await db.SaveChangesAsync(ct);
        return new CategoryDto(category.Id, category.Name, category.Color, category.Icon);
    }

    public async Task DeleteCategoryAsync(Guid id, CancellationToken ct)
    {
        var category = await FindCategoryAsync(id, ct);
        if (await db.Expenses.AnyAsync(e => e.CategoryId == id, ct))
        {
            throw new ConflictException("Nhóm này đang có khoản chi. Chuyển các khoản đó sang nhóm khác trước.");
        }

        db.ExpenseCategories.Remove(category);
        await db.SaveChangesAsync(ct);
    }

    public async Task SetBudgetAsync(SetBudgetRequest request, CancellationToken ct)
    {
        var month = ParseMonth(request.Month);
        if (request.CategoryId is { } categoryId)
        {
            await FindCategoryAsync(categoryId, ct);
        }

        var budget = await db.Budgets.FirstOrDefaultAsync(b => b.Month == month && b.CategoryId == request.CategoryId, ct);
        if (request.Amount is not { } amount)
        {
            if (budget is not null)
            {
                db.Budgets.Remove(budget);
            }
        }
        else if (budget is null)
        {
            db.Budgets.Add(new Budget { CategoryId = request.CategoryId, Month = month, Amount = amount });
        }
        else
        {
            budget.Amount = amount;
        }

        await db.SaveChangesAsync(ct);
    }

    private async Task<ExpenseCategory> FindCategoryAsync(Guid id, CancellationToken ct) =>
        await db.ExpenseCategories.FirstOrDefaultAsync(c => c.Id == id, ct)
        ?? throw new NotFoundException("Không tìm thấy nhóm chi tiêu này.");

    private static DateOnly ParseMonth(string month) =>
        DateOnly.TryParseExact(month + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var first) && first.Year is >= 2000 and <= 2100
            ? first
            : throw new InvalidInputException("Tháng không hợp lệ.");

    private static string FormatMonth(DateOnly month) => month.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
