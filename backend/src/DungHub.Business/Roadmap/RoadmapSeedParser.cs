using System.Globalization;
using System.Text.RegularExpressions;

namespace DungHub.Business.Roadmap;

public sealed record SeedTask(string Key, string Title, string? Link, bool Completed);

public sealed record SeedPhase(string Key, string Title, DateOnly StartDate, DateOnly EndDate, bool IsParallel, IReadOnlyList<SeedTask> Tasks);

/// <summary>Reads docs/roadmap-seed.md: "## Giai đoạn N — Tuần a–b: title" headings followed by "- [ ] task" lines.</summary>
public static partial class RoadmapSeedParser
{
    public static IReadOnlyList<SeedPhase> Parse(string markdown)
    {
        var start = StartDateRegex().Match(markdown);
        if (!start.Success)
        {
            throw new FormatException("Roadmap seed has no 'Bắt đầu: dd/MM/yyyy' line.");
        }

        var firstDay = DateOnly.ParseExact(start.Groups[1].Value, "dd/MM/yyyy", CultureInfo.InvariantCulture);
        var phases = new List<SeedPhase>();
        List<SeedTask>? tasks = null;

        foreach (var line in markdown.Split('\n').Select(l => l.Trim()))
        {
            if (line.StartsWith("## ", StringComparison.Ordinal))
            {
                tasks = null;
                var phase = PhaseRegex().Match(line);
                var parallel = ParallelRegex().Match(line);
                if (phase.Success)
                {
                    var from = int.Parse(phase.Groups["from"].Value, CultureInfo.InvariantCulture);
                    var to = phase.Groups["to"].Success ? int.Parse(phase.Groups["to"].Value, CultureInfo.InvariantCulture) : from;
                    var weeks = from == to ? $"Tuần {from}" : $"Tuần {from}–{to}";
                    tasks = [];
                    phases.Add(new SeedPhase(
                        $"phase-{phase.Groups["number"].Value}",
                        $"{weeks}: {phase.Groups["title"].Value}",
                        firstDay.AddDays(7 * (from - 1)),
                        firstDay.AddDays((7 * to) - 1),
                        IsParallel: false,
                        tasks));
                }
                else if (parallel.Success)
                {
                    var weeks = int.Parse(parallel.Groups["weeks"].Value, CultureInfo.InvariantCulture);
                    tasks = [];
                    phases.Add(new SeedPhase("parallel", line[3..], firstDay, firstDay.AddDays((7 * weeks) - 1), IsParallel: true, tasks));
                }
            }
            else if (tasks is not null && TaskRegex().Match(line) is { Success: true } task)
            {
                var text = task.Groups["text"].Value.Replace("*", "", StringComparison.Ordinal).Trim();
                var link = LinkRegex().Match(text);
                tasks.Add(new SeedTask(
                    $"{phases[^1].Key}/task-{tasks.Count + 1}",
                    text,
                    link.Success ? $"https://{link.Value}" : null,
                    Completed: task.Groups["mark"].Value is "x" or "X"));
            }
        }

        return phases;
    }

    public static IReadOnlyList<SeedPhase> ParseEmbedded()
    {
        using var stream = typeof(RoadmapSeedParser).Assembly.GetManifestResourceStream("roadmap-seed.md")
            ?? throw new InvalidOperationException("roadmap-seed.md is not embedded.");
        using var reader = new StreamReader(stream);
        return Parse(reader.ReadToEnd());
    }

    [GeneratedRegex(@"Bắt đầu:\s*(\d{2}/\d{2}/\d{4})")]
    private static partial Regex StartDateRegex();

    [GeneratedRegex(@"^## Giai đoạn (?<number>\d+) — Tuần (?<from>\d+)(?:–(?<to>\d+))?: (?<title>.+)$")]
    private static partial Regex PhaseRegex();

    [GeneratedRegex(@"^## Song song cả (?<weeks>\d+) tuần$")]
    private static partial Regex ParallelRegex();

    [GeneratedRegex(@"^- \[(?<mark>[ xX])\] (?<text>.+)$")]
    private static partial Regex TaskRegex();

    [GeneratedRegex(@"(?:[a-z0-9-]+\.)+(?:com|org|io|dev)(?:/[A-Za-z0-9/_-]*)?")]
    private static partial Regex LinkRegex();
}
