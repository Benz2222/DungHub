using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DungHub.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddGitHubUsername : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "github_username",
                table: "users",
                type: "character varying(39)",
                maxLength: 39,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "github_username",
                table: "users");
        }
    }
}
