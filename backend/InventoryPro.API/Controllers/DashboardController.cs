using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetDashboardStats()
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        Guid.TryParse(userIdStr, out var userId);

        var stats = await _dashboardService.GetDashboardStatsAsync(userId, role);
        return Ok(stats);
    }

    [HttpGet("sales-chart")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetSalesChartData([FromQuery] int months = 6)
    {
        var chartData = await _dashboardService.GetSalesChartDataAsync(months);
        return Ok(chartData);
    }

    [HttpGet("top-selling-products")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetTopSellingProducts([FromQuery] int topCount = 5)
    {
        var products = await _dashboardService.GetTopSellingProductsAsync(topCount);
        return Ok(products);
    }

    [HttpGet("recent-transactions")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetRecentTransactions([FromQuery] int count = 10)
    {
        var transactions = await _dashboardService.GetRecentTransactionsAsync(count);
        return Ok(transactions);
    }

    [HttpGet("low-stock")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetLowStockProducts()
    {
        var products = await _dashboardService.GetLowStockProductsAsync();
        return Ok(products);
    }

    [HttpGet("out-of-stock")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetOutOfStockProducts()
    {
        var products = await _dashboardService.GetOutOfStockProductsAsync();
        return Ok(products);
    }

    [HttpGet("category-summary")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetCategoryStockSummary()
    {
        var summary = await _dashboardService.GetCategoryStockSummaryAsync();
        return Ok(summary);
    }
}
