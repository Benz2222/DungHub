using System.Globalization;
using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Business.Roadmap;
using DungHub.Business.Wallet;

namespace DungHub.Tests.Unit;

public class RulesTests
{
    [Theory]
    [InlineData("Gọi 0912345678 nhé", "Gọi [số điện thoại] nhé")]
    [InlineData("ĐT: 091 234 5678.", "ĐT: [số điện thoại].")]
    [InlineData("ĐT: 0912.345.678", "ĐT: [số điện thoại]")]
    [InlineData("(+84) 912-345-678", "[số điện thoại]")]
    [InlineData("+84912345678", "[số điện thoại]")]
    [InlineData("84 912 345 678", "[số điện thoại]")]
    [InlineData("a.b+c@mail.example.com | GitHub", "[email] | GitHub")]
    public void Masks_phone_numbers_and_emails(string text, string expected) => Assert.Equal(expected, PersonalDataMasker.Mask(text));

    [Theory]
    [InlineData("GPA 3.2/4.0, 2022 - 2026")]
    [InlineData("10/2024 - 03/2025, C# 12, .NET 10")]
    [InlineData("Phục vụ 1.000.000 request")]
    public void Leaves_ordinary_numbers_alone(string text) => Assert.Equal(text, PersonalDataMasker.Mask(text));

    [Theory]
    [InlineData(799, BudgetAlert.None, 79)]
    [InlineData(800, BudgetAlert.Near, 80)]
    [InlineData(999, BudgetAlert.Near, 99)]
    [InlineData(1000, BudgetAlert.Over, 100)]
    [InlineData(1500, BudgetAlert.Over, 150)]
    public void Budget_warns_at_80_and_100_percent(long spent, BudgetAlert alert, int percent)
    {
        var result = WalletService.Summarize(null, spent, 1000);
        Assert.Equal((alert, percent), (result.Alert, result.Percent));
    }

    [Fact]
    public void Streak_survives_until_today_is_over()
    {
        var today = new DateOnly(2026, 12, 14);
        DateOnly Ago(int days) => today.AddDays(-days);
        Assert.Equal(3, CodingStatsService.Streak([Ago(0), Ago(1), Ago(2), Ago(4)], today));
        Assert.Equal(2, CodingStatsService.Streak([Ago(1), Ago(2)], today));
        Assert.Equal(0, CodingStatsService.Streak([Ago(2)], today));
    }

    [Fact]
    public void A_new_day_starts_at_midnight_in_Vietnam()
    {
        Assert.Equal(new DateOnly(2026, 12, 14), new DateTimeOffset(2026, 12, 14, 16, 59, 0, TimeSpan.Zero).ToVietnamDate());
        Assert.Equal(new DateOnly(2026, 12, 15), new DateTimeOffset(2026, 12, 14, 17, 0, 0, TimeSpan.Zero).ToVietnamDate());
        Assert.Equal(new DateOnly(2026, 12, 14), new DateOnly(2026, 12, 20).StartOfWeek());
    }

    [Fact]
    public void Seed_file_parses_into_seven_phases_and_the_parallel_one()
    {
        var phases = RoadmapSeedParser.ParseEmbedded();

        Assert.Equal([8, 4, 3, 3, 3, 3, 2, 3], phases.Select(p => p.Tasks.Count));
        Assert.Equal("Tuần 1: chứng chỉ nhanh", phases[0].Title);
        Assert.Equal((new DateOnly(2026, 12, 8), new DateOnly(2026, 12, 14)), (phases[0].StartDate, phases[0].EndDate));
        Assert.Equal((new DateOnly(2026, 12, 15), new DateOnly(2026, 12, 28)), (phases[1].StartDate, phases[1].EndDate));
        Assert.Equal([7], phases.Select((p, i) => (p, i)).Where(x => x.p.IsParallel).Select(x => x.i));
        Assert.Equal(new DateOnly(2027, 3, 1), phases[^1].EndDate);
        Assert.Equal("https://hackerrank.com/skills-verification", phases[0].Tasks[0].Link);
        Assert.DoesNotContain(phases.SelectMany(p => p.Tasks), t => t.Title.Contains('*', StringComparison.Ordinal));
        Assert.Equal(29, phases.SelectMany(p => p.Tasks).Select(t => t.Key).Distinct().Count());
    }

    [Theory]
    [InlineData("2026-12-01", 0)]
    [InlineData("2026-12-14", 0)]
    [InlineData("2026-12-15", 1)]
    [InlineData("2027-06-01", 6)]
    public void Current_phase_follows_the_date_and_is_never_the_parallel_one(string today, int expected)
    {
        var phases = RoadmapSeedParser.ParseEmbedded()
            .Select(p => new RoadmapPhase { Title = p.Title, StartDate = p.StartDate, EndDate = p.EndDate, IsParallel = p.IsParallel }).ToList();
        Assert.Same(phases[expected], RoadmapService.FindCurrent(phases, DateOnly.Parse(today, CultureInfo.InvariantCulture)));
    }
}
