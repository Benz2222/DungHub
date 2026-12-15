using DungHub.Business.Common;
using DungHub.Business.Wallet;
using Microsoft.AspNetCore.Mvc;

namespace DungHub.Api.Controllers;

[ApiController]
[Route("api/wallet")]
public sealed class WalletController(WalletService wallet, ExpenseDraftService drafts) : ControllerBase
{
    /// <summary>Month is yyyy-MM; the current month when missing.</summary>
    [HttpGet]
    public Task<WalletDto> Get(string? month, CancellationToken ct) => wallet.GetAsync(month, ct);

    [HttpPost("expenses")]
    public Task<ExpenseDto> CreateExpense(SaveExpenseRequest request, CancellationToken ct) => wallet.SaveExpenseAsync(null, request, ct);

    [HttpPut("expenses/{id:guid}")]
    public Task<ExpenseDto> UpdateExpense(Guid id, SaveExpenseRequest request, CancellationToken ct) => wallet.SaveExpenseAsync(id, request, ct);

    [HttpDelete("expenses/{id:guid}")]
    public async Task<IActionResult> DeleteExpense(Guid id, CancellationToken ct)
    {
        await wallet.DeleteExpenseAsync(id, ct);
        return NoContent();
    }

    [HttpPost("categories")]
    public Task<CategoryDto> CreateCategory(SaveCategoryRequest request, CancellationToken ct) => wallet.SaveCategoryAsync(null, request, ct);

    [HttpPut("categories/{id:guid}")]
    public Task<CategoryDto> UpdateCategory(Guid id, SaveCategoryRequest request, CancellationToken ct) => wallet.SaveCategoryAsync(id, request, ct);

    [HttpDelete("categories/{id:guid}")]
    public async Task<IActionResult> DeleteCategory(Guid id, CancellationToken ct)
    {
        await wallet.DeleteCategoryAsync(id, ct);
        return NoContent();
    }

    [HttpPut("budgets")]
    public async Task<IActionResult> SetBudget(SetBudgetRequest request, CancellationToken ct)
    {
        await wallet.SetBudgetAsync(request, ct);
        return NoContent();
    }

    [HttpPost("drafts/text")]
    public Task<ExpenseDraftDto> DraftFromText(QuickEntryRequest request, CancellationToken ct) => drafts.FromTextAsync(request.Text, ct);

    [HttpPost("drafts/category")]
    public Task<CategoryGuessDto> GuessCategory(GuessCategoryRequest request, CancellationToken ct) => drafts.GuessCategoryAsync(request.Title, ct);

    [HttpPost("drafts/receipt")]
    [RequestSizeLimit(ExpenseDraftService.MaxImageBytes + (64 * 1024))]
    public async Task<ExpenseDraftDto> DraftFromReceipt(IFormFile image, CancellationToken ct)
    {
        if (image.Length > ExpenseDraftService.MaxImageBytes)
        {
            throw new InvalidInputException("Ảnh lớn hơn 5 MB.");
        }

        using var buffer = new MemoryStream((int)image.Length);
        await image.CopyToAsync(buffer, ct);
        return await drafts.FromReceiptAsync(buffer.ToArray(), ct);
    }
}
