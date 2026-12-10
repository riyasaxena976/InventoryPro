using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace InventoryPro.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddStoreProfileFieldsToShopSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AdministratorName",
                table: "ShopSettings",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "City",
                table: "ShopSettings",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OwnerName",
                table: "ShopSettings",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PinCode",
                table: "ShopSettings",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "State",
                table: "ShopSettings",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AdministratorName",
                table: "ShopSettings");

            migrationBuilder.DropColumn(
                name: "City",
                table: "ShopSettings");

            migrationBuilder.DropColumn(
                name: "OwnerName",
                table: "ShopSettings");

            migrationBuilder.DropColumn(
                name: "PinCode",
                table: "ShopSettings");

            migrationBuilder.DropColumn(
                name: "State",
                table: "ShopSettings");
        }
    }
}
