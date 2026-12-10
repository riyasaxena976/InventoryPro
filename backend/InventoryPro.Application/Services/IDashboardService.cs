using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface IDashboardService
{
    Task<DashboardStatsDto> GetDashboardStatsAsync(Guid? userId = null, string? role = null);
    Task<IEnumerable<SalesChartDataDto>> GetSalesChartDataAsync(int months = 6);
    Task<IEnumerable<TopSellingProductDto>> GetTopSellingProductsAsync(int topCount = 5);
    Task<IEnumerable<RecentTransactionDto>> GetRecentTransactionsAsync(int count = 10);
    Task<IEnumerable<LowStockProductDto>> GetLowStockProductsAsync();
    Task<IEnumerable<LowStockProductDto>> GetOutOfStockProductsAsync();
    Task<IEnumerable<CategoryStockSummaryDto>> GetCategoryStockSummaryAsync();
}
