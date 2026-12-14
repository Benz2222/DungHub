using DungHub.Business.Wallet;

namespace DungHub.Tests.Unit;

public class MoneyParserTests
{
    [Theory]
    [InlineData("cơm tấm 35k", "Cơm tấm", 35_000)]
    [InlineData("cơm tấm 35.000", "Cơm tấm", 35_000)]
    [InlineData("cơm tấm 35,000đ", "Cơm tấm", 35_000)]
    [InlineData("cơm tấm 35000", "Cơm tấm", 35_000)]
    [InlineData("tiền phòng 1tr2", "Tiền phòng", 1_200_000)]
    [InlineData("tiền phòng 1tr25", "Tiền phòng", 1_250_000)]
    [InlineData("tiền phòng 1TR250", "Tiền phòng", 1_250_000)]
    [InlineData("laptop 1,5 triệu", "Laptop", 1_500_000)]
    [InlineData("laptop 12.5tr", "Laptop", 12_500_000)]
    [InlineData("học phí 1.200k", "Học phí", 1_200_000)]
    [InlineData("gửi xe 5 nghìn", "Gửi xe", 5_000)]
    [InlineData("bánh mì 15 ngàn", "Bánh mì", 15_000)]
    [InlineData("phở 35k5", "Phở", 35_500)]
    [InlineData("35k cơm tấm", "Cơm tấm", 35_000)]
    [InlineData("2 ly trà sữa 50k", "2 ly trà sữa", 50_000)]
    [InlineData("sách 1.250.000 vnd", "Sách", 1_250_000)]
    [InlineData("grab 5km 32k", "Grab 5km", 32_000)]
    [InlineData("50k", "Khoản chi", 50_000)]
    public void Reads_the_amount_and_the_title(string text, string title, long amount) =>
        Assert.Equal(new ParsedExpense(title, amount), MoneyParser.Parse(text));

    [Theory]
    [InlineData("cơm tấm")]
    [InlineData("cơm tấm 35")]
    [InlineData("đi 5km")]
    [InlineData("0k")]
    [InlineData("1.5tr2")]
    [InlineData("99999999999999999999tr")]
    [InlineData("cơm 35.00")]
    public void Refuses_to_guess_when_the_amount_is_unclear(string text) => Assert.Null(MoneyParser.Parse(text));
}
