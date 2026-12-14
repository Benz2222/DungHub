using System.Text.RegularExpressions;

namespace DungHub.Business.Ai;

/// <summary>Removes phone numbers and emails from text before it leaves the app.</summary>
public static partial class PersonalDataMasker
{
    public static string Mask(string text) =>
        PhoneRegex().Replace(EmailRegex().Replace(text, "[email]"), "[số điện thoại]");

    [GeneratedRegex(@"[A-Z0-9._%+-]+\s?@\s?[A-Z0-9-]+(?:\.[A-Z0-9-]+)+", RegexOptions.IgnoreCase)]
    private static partial Regex EmailRegex();

    // Vietnamese numbers: 0 or +84 / 84 / (+84), then 9 or 10 digits, with spaces, dots or dashes anywhere between.
    [GeneratedRegex(@"(?<![\d.])(?:\(?\+?84\)?|\(?0)(?:[ \t.\-()]{0,2}\d){9,10}(?!\d)")]
    private static partial Regex PhoneRegex();
}
