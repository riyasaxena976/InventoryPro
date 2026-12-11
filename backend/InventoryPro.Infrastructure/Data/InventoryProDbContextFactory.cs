using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace InventoryPro.Infrastructure.Data;

public sealed class InventoryProDbContextFactory : IDesignTimeDbContextFactory<InventoryProDbContext>
{
    public InventoryProDbContext CreateDbContext(string[] args)
    {
        var connectionString =
            Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
            ?? "Host=localhost;Port=5432;Database=inventorypro;Username=postgres;Password=change-me;SSL Mode=Prefer;Trust Server Certificate=true";

        var options = new DbContextOptionsBuilder<InventoryProDbContext>()
            .UseNpgsql(connectionString, npgsql => npgsql.MigrationsAssembly(
                typeof(InventoryProDbContext).Assembly.FullName))
            .Options;

        return new InventoryProDbContext(options);
    }
}
