using System.Globalization;
using System.Text.RegularExpressions;

namespace DungHub.Business.Wallet;

public sealed record ParsedExpense(string Title, long Amount);

/// <summary>Reads Vietnamese shorthand amounts: "35k", "35k5", "35.000đ", "1tr2", "1,5 triệu", "50 nghìn".</summary>
public static partial class MoneyParser
{
    public const long MaxAmount = 100_000_000_000;

    /// <summary>Returns null when there is no clear amount. A bare "35" is refused rather than guessed.</summary>
    public static ParsedExpense? Parse(string text)
    {
        // An amount with a unit beats a plain number, so "2 ly trà sữa 50k" is 50.000đ. The last one wins.
        var match = UnitRegex().Matches(text).LastOrDefault()
            ?? PlainRegex().Matches(text).LastOrDefault();
        if (match is null)
        {
            return null;
        }

        var amount = match.Groups["unit"].Success ? WithUnit(match) : Plain(match);
        if (amount is null or <= 0 or > MaxAmount)
        {
            return null;
        }

        var title = SpacesRegex().Replace(text.Remove(match.Index, match.Length), " ").Trim(' ', ',', '.', '-', ':', ';');
        title = title.Length == 0 ? "Khoản chi" : char.ToUpper(title[0], CultureInfo.InvariantCulture) + title[1..];
        return new ParsedExpense(title, amount.Value);
    }

    private static long? WithUnit(Match match)
    {
        var unit = match.Groups["unit"].Value.ToLowerInvariant() is "k" or "nghìn" or "ngàn" or "nghin" or "ngan" ? 1_000m : 1_000_000m;
        var number = match.Groups["number"].Value;

        // "1.200k" groups thousands; "1.5tr" and "1,5tr" are decimals.
        number = GroupedRegex().IsMatch(number)
            ? number.Replace(".", "", StringComparison.Ordinal).Replace(",", "", StringComparison.Ordinal)
            : number.Replace(',', '.');
        if (!decimal.TryParse(number, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value) || value > MaxAmount)
        {
            return null;
        }

        // The digits after the unit continue the number: 1tr2 = 1.2 million, 1tr25 = 1.25 million, 35k5 = 35.5 thousand.
        var tail = match.Groups["tail"].Value;
        if (tail.Length > 0)
        {
            if (value != decimal.Truncate(value))
            {
                return null;
            }

            value += decimal.Parse("0." + tail, CultureInfo.InvariantCulture);
        }

        var amount = value * unit;
        return amount == decimal.Truncate(amount) && amount <= MaxAmount ? (long)amount : null;
    }

    private static long? Plain(Match match)
    {
        var digits = match.Groups["number"].Value.Replace(".", "", StringComparison.Ordinal).Replace(",", "", StringComparison.Ordinal);
        return long.TryParse(digits, NumberStyles.None, CultureInfo.InvariantCulture, out var value) && value >= 1_000 ? value : null;
    }

    [GeneratedRegex(@"(?<![\p{L}\d.,])(?<number>\d+(?:[.,]\d+)*)\s*(?<unit>nghìn|ngàn|nghin|ngan|triệu|trieu|tr|k)(?<tail>\d{1,3})?\s*(?:đồng|vnđ|vnd|đ)?(?![\p{L}\d])", RegexOptions.IgnoreCase)]
    private static partial Regex UnitRegex();

    [GeneratedRegex(@"(?<![\p{L}\d.,])(?<number>\d{1,3}(?:[.,]\d{3})+|\d{4,})\s*(?:đồng|vnđ|vnd|đ)?(?![\p{L}\d]|[.,]\d)", RegexOptions.IgnoreCase)]
    private static partial Regex PlainRegex();

    [GeneratedRegex(@"^\d{1,3}(?:[.,]\d{3})+$")]
    private static partial Regex GroupedRegex();

    [GeneratedRegex(@"\s+")]
    private static partial Regex SpacesRegex();
}
