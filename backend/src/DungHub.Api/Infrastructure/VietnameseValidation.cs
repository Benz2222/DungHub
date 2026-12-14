using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;

namespace DungHub.Api.Infrastructure;

/// <summary>Gives the built-in validation attributes a Vietnamese message unless one was written on the attribute.</summary>
public sealed class VietnameseValidation : IValidationMetadataProvider
{
    public void CreateValidationMetadata(ValidationMetadataProviderContext context)
    {
        // Email and URL attributes come with an English message already set, so theirs is always replaced.
        foreach (var attribute in context.ValidationMetadata.ValidatorMetadata.OfType<ValidationAttribute>())
        {
            var message = attribute switch
            {
                RequiredAttribute => "Còn ô bắt buộc chưa điền.",
                StringLengthAttribute { MinimumLength: > 0 } => "Cần ít nhất {2} ký tự.",
                EmailAddressAttribute => "Email chưa đúng.",
                StringLengthAttribute => "Nội dung dài quá {1} ký tự.",
                UrlAttribute => "Link phải bắt đầu bằng http:// hoặc https://.",
                _ => null,
            };
            if (message is not null && (attribute is DataTypeAttribute || attribute.ErrorMessage is null))
            {
                attribute.ErrorMessage = message;
            }
        }
    }

    public static IActionResult CreateResponse(ActionContext context)
    {
        // Prefer one of our own messages; JSON parse errors are in English and mean nothing to the user.
        var message = context.ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage)
            .FirstOrDefault(m => m.Any(c => c > 127));
        return new BadRequestObjectResult(new ValidationProblemDetails(context.ModelState)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "Dữ liệu chưa hợp lệ",
            Detail = message ?? "Kiểm tra lại các ô vừa nhập.",
        });
    }
}
