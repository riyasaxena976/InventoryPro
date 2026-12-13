using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;
    private readonly ILogger<DashboardController> _logger;

    public DashboardController(
        IDashboardService dashboardService,
        ILogger<DashboardController> logger)
    {
        _dashboardService = dashboardService;
        _logger = logger;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetDashboardStats()
    {
        try
        {
            var role = User.FindFirst(ClaimTypes.Role)?.Value;
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            Guid.TryParse(userIdStr, out var userId);

            var stats = await _dashboardService.GetDashboardStatsAsync(userId, role);
            return Ok(stats);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Dashboard stats API failed.");
            return StatusCode(500, new { message = "Failed to load dashboard statistics." });
        }
    }

    [HttpGet("sales-chart")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetSalesChartData([FromQuery] int months = 6)
    {
        try
        {
            var chartData = await _dashboardService.GetSalesChartDataAsync(months);
            return Ok(chartData);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Sales chart API failed. Requested months: {Months}", months);

            return StatusCode(500, new
            {
                message = "Failed to load sales chart."
            });
        }
    }

    [HttpGet("top-selling-products")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetTopSellingProducts([FromQuery] int topCount = 5)
    {
        try
        {
            var products = await _dashboardService.GetTopSellingProductsAsync(topCount);
            return Ok(products);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Top selling products API failed. Requested topCount: {TopCount}", topCount);
            return StatusCode(500, new { message = "Failed to load top-selling products." });
        }
    }

    [HttpGet("recent-transactions")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetRecentTransactions([FromQuery] int count = 10)
    {
        try
        {
            var transactions = await _dashboardService.GetRecentTransactionsAsync(count);
            return Ok(transactions);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Recent transactions API failed. Requested count: {Count}", count);
            return StatusCode(500, new { message = "Failed to load recent transactions." });
        }
    }

    [HttpGet("low-stock")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetLowStockProducts()
    {
        try
        {
            var products = await _dashboardService.GetLowStockProductsAsync();
            return Ok(products);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Low stock products API failed.");
            return StatusCode(500, new { message = "Failed to load low-stock products." });
        }
    }

    [HttpGet("out-of-stock")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetOutOfStockProducts()
    {
        try
        {
            var products = await _dashboardService.GetOutOfStockProductsAsync();
            return Ok(products);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Out of stock products API failed.");
            return StatusCode(500, new { message = "Failed to load out-of-stock products." });
        }
    }

    [HttpGet("category-summary")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetCategoryStockSummary()
    {
        try
        {
            var summary = await _dashboardService.GetCategoryStockSummaryAsync();
            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Category stock summary API failed.");
            return StatusCode(500, new { message = "Failed to load category stock summary." });
        }
    }
}