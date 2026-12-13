using InventoryPro.Application.DTOs;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class DashboardService : IDashboardService
{
    private readonly InventoryProDbContext _context;

    public DashboardService(InventoryProDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardStatsDto> GetDashboardStatsAsync(Guid? userId = null, string? role = null)
    {
        var now = DateTime.UtcNow;
        var today = new DateTime(now.Year, now.Month, now.Day, 0, 0, 0, DateTimeKind.Utc);
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        // Single SQL-side aggregate over active products (zero entity materialization)
        var prodAgg = await _context.Products
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.IsActive)
            .GroupBy(_ => 1)
            .Select(g => new
            {
                TotalProducts = g.Count(),
                TotalStock = g.Sum(p => p.CurrentStock),
                LowStockProducts = g.Count(p => p.CurrentStock > 0 && p.CurrentStock <= p.MinimumStockLevel),
                OutOfStockProducts = g.Count(p => p.CurrentStock == 0),
                InventoryCostValue = g.Sum(p => p.PurchasePrice * p.CurrentStock),
                InventoryRetailValue = g.Sum(p => p.SellingPrice * p.CurrentStock)
            })
            .FirstOrDefaultAsync();

        var totalProducts = prodAgg?.TotalProducts ?? 0;
        var totalStock = prodAgg?.TotalStock ?? 0;
        var lowStockProducts = prodAgg?.LowStockProducts ?? 0;
        var outOfStockProducts = prodAgg?.OutOfStockProducts ?? 0;
        var inventoryCostValue = prodAgg?.InventoryCostValue ?? 0m;
        var inventoryRetailValue = prodAgg?.InventoryRetailValue ?? 0m;

        var totalCategories = await _context.Categories.AsNoTracking().CountAsync(c => c.IsActive);

        // Include completed and legacy empty-status sales, exclude Refunded/Cancelled
        var salesBase = _context.Sales
            .AsNoTracking()
            .Where(s => s.SaleStatus != "Refunded" && s.SaleStatus != "Cancelled");

        var isStaff = string.Equals(role, "Staff", StringComparison.OrdinalIgnoreCase);
        if (isStaff)
        {
            if (!userId.HasValue || userId.Value == Guid.Empty)
                salesBase = salesBase.Where(_ => false);
            else
                salesBase = salesBase.Where(s => s.CreatedBy == userId.Value);
        }

        var salesAgg = await salesBase
            .GroupBy(_ => 1)
            .Select(g => new
            {
                TotalSales = g.Sum(s => s.GrandTotal),
                TotalBills = g.Count(),
                TotalDiscount = g.Sum(s => s.DiscountAmount),
                TodayRevenue = g.Where(s => s.SaleDate >= today).Sum(s => s.GrandTotal),
                MonthlyRevenue = g.Where(s => s.SaleDate >= monthStart).Sum(s => s.GrandTotal)
            })
            .FirstOrDefaultAsync();

        var totalSales = salesAgg?.TotalSales ?? 0m;
        var totalBills = salesAgg?.TotalBills ?? 0;
        var todayRevenue = salesAgg?.TodayRevenue ?? 0m;
        var monthlyRevenue = salesAgg?.MonthlyRevenue ?? 0m;

        if (isStaff)
        {
            return new DashboardStatsDto
            {
                TotalProducts = totalProducts,
                TotalCategories = totalCategories,
                TotalSales = totalSales,
                TotalBills = totalBills,
                TodayRevenue = todayRevenue,
                MonthlyRevenue = monthlyRevenue
            };
        }

        var totalBrands = await _context.Brands.AsNoTracking().CountAsync(b => b.IsActive);

        // Flat SQL-side profit aggregate (avoids correlated subquery & entity materialization)
        var rawMargin = await _context.SaleItems
            .AsNoTracking()
            .Where(si => si.Sale != null &&
                         si.Product != null &&
                         si.Sale.SaleStatus != "Refunded" &&
                         si.Sale.SaleStatus != "Cancelled")
            .SumAsync(si => (si.UnitPrice - si.Product!.PurchasePrice) * si.Quantity);

        var totalBillDiscount = salesAgg?.TotalDiscount ?? 0m;
        var grossProfit = Math.Max(0m, rawMargin - totalBillDiscount);

        var monthlyExpenses = await _context.Expenses
            .AsNoTracking()
            .Where(e => e.ExpenseDate >= monthStart)
            .SumAsync(e => e.Amount);

        var userCounts = await _context.Users
            .AsNoTracking()
            .Where(u => !u.IsDeleted && u.AccountStatus == "Active" && (u.Role == "Manager" || u.Role == "Staff"))
            .GroupBy(u => u.Role)
            .Select(g => new { Role = g.Key, Count = g.Count() })
            .ToListAsync();

        var totalManagers = userCounts.FirstOrDefault(x => x.Role == "Manager")?.Count ?? 0;
        var totalBillingStaff = userCounts.FirstOrDefault(x => x.Role == "Staff")?.Count ?? 0;
        var totalStaff = totalManagers + totalBillingStaff;

        var pendingManagerApprovals = await _context.ManagerDetails
            .AsNoTracking()
            .CountAsync(m => m.ApprovalStatus == "Pending" && m.User != null && !m.User.IsDeleted);

        var pendingStaffApprovals = await _context.StaffDetails
            .AsNoTracking()
            .CountAsync(s => s.ApprovalStatus == "Pending" && s.User != null && !s.User.IsDeleted);

        var activeDiscounts = await _context.Discounts
            .AsNoTracking()
            .CountAsync(d => d.IsActive && d.StartDate <= now && d.EndDate >= now);

        return new DashboardStatsDto
        {
            TotalProducts = totalProducts,
            TotalCategories = totalCategories,
            TotalBrands = totalBrands,
            TotalStock = totalStock,
            TotalSales = totalSales,
            TotalBills = totalBills,
            TodayRevenue = todayRevenue,
            MonthlyRevenue = monthlyRevenue,
            GrossProfit = grossProfit,
            EstimatedProfit = grossProfit - monthlyExpenses,
            InventoryCostValue = inventoryCostValue,
            InventoryRetailValue = inventoryRetailValue,
            LowStockProducts = lowStockProducts,
            OutOfStockProducts = outOfStockProducts,
            PendingPurchases = await _context.PurchaseOrders.AsNoTracking().CountAsync(po => po.OrderStatus == "Pending"),
            PendingApprovals = pendingManagerApprovals + pendingStaffApprovals,
            TotalManagers = totalManagers,
            TotalBillingStaff = totalBillingStaff,
            TotalStaff = totalStaff,
            PendingManagerApprovals = pendingManagerApprovals,
            PendingStaffApprovals = pendingStaffApprovals,
            ActiveDiscounts = activeDiscounts
        };
    }

    public async Task<IEnumerable<SalesChartDataDto>> GetSalesChartDataAsync(int months = 6)
    {
        months = Math.Clamp(months, 1, 24);

        var now = DateTime.UtcNow;
        var currentMonthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var anchor = currentMonthStart.AddMonths(-(months - 1));

        var salesByMonth = (await _context.Sales
            .AsNoTracking()
            .Where(s => s.SaleDate >= anchor &&
                        s.SaleStatus != "Refunded" &&
                        s.SaleStatus != "Cancelled")
            .GroupBy(s => new { s.SaleDate.Year, s.SaleDate.Month })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                Total = g.Sum(s => s.GrandTotal),
                Discounts = g.Sum(s => s.DiscountAmount)
            })
            .ToListAsync())
            .ToDictionary(x => (x.Year, x.Month));

        var profitByMonth = (await _context.SaleItems
            .AsNoTracking()
            .Where(si => si.Sale != null &&
                         si.Product != null &&
                         si.Sale.SaleDate >= anchor &&
                         si.Sale.SaleStatus != "Refunded" &&
                         si.Sale.SaleStatus != "Cancelled")
            .Select(si => new
            {
                si.Sale!.SaleDate.Year,
                si.Sale!.SaleDate.Month,
                Margin = (si.UnitPrice - si.Product!.PurchasePrice) * si.Quantity
            })
            .GroupBy(x => new { x.Year, x.Month })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                Margin = g.Sum(x => x.Margin)
            })
            .ToListAsync())
            .ToDictionary(x => (x.Year, x.Month), x => x.Margin);

        var purchasesByMonth = (await _context.PurchaseOrders
            .AsNoTracking()
            .Where(po => po.CreatedAt >= anchor && po.OrderStatus != "Cancelled")
            .GroupBy(po => new { po.CreatedAt.Year, po.CreatedAt.Month })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                Total = g.Sum(po => po.GrandTotal)
            })
            .ToListAsync())
            .ToDictionary(x => (x.Year, x.Month), x => x.Total);

        var chartData = new List<SalesChartDataDto>(months);

        for (int i = months - 1; i >= 0; i--)
        {
            var monthStart = currentMonthStart.AddMonths(-i);
            var key = (monthStart.Year, monthStart.Month);

            salesByMonth.TryGetValue(key, out var saleEntry);
            profitByMonth.TryGetValue(key, out var monthlyMargin);
            purchasesByMonth.TryGetValue(key, out var monthlyPurchase);

            chartData.Add(new SalesChartDataDto
            {
                Period = monthStart.ToString("MMM yyyy"),
                Sales = saleEntry?.Total ?? 0m,
                Profit = Math.Max(0m, monthlyMargin - (saleEntry?.Discounts ?? 0m)),
                Purchase = monthlyPurchase
            });
        }

        return chartData;
    }

    public async Task<IEnumerable<TopSellingProductDto>> GetTopSellingProductsAsync(int topCount = 5)
    {
        topCount = Math.Clamp(topCount, 1, 100);

        return await _context.SaleItems
            .AsNoTracking()
            .Where(si => si.Sale != null &&
                         si.Product != null &&
                         si.Sale.SaleStatus != "Refunded" &&
                         si.Sale.SaleStatus != "Cancelled")
            .GroupBy(si => new { si.ProductId, si.Product!.ProductCode, si.Product!.ProductName, si.Product!.Brand })
            .Select(g => new TopSellingProductDto
            {
                ProductId = g.Key.ProductId,
                ProductCode = g.Key.ProductCode,
                ProductName = g.Key.ProductName,
                Brand = g.Key.Brand,
                TotalSold = g.Sum(si => si.Quantity),
                Revenue = g.Sum(si => si.LineTotal)
            })
            .OrderByDescending(p => p.TotalSold)
            .ThenByDescending(p => p.Revenue)
            .Take(topCount)
            .ToListAsync();
    }

    public async Task<IEnumerable<RecentTransactionDto>> GetRecentTransactionsAsync(int count = 10)
    {
        count = Math.Clamp(count, 1, 100);

        return await _context.Sales
            .AsNoTracking()
            .OrderByDescending(s => s.SaleDate)
            .Take(count)
            .Select(s => new RecentTransactionDto
            {
                TransactionId = s.SaleId,
                TransactionType = s.SaleStatus == "Refunded" ? "Refund" : (s.SaleStatus == "Cancelled" ? "Cancelled" : "Sale"),
                Description = $"{s.SaleStatus} - Invoice #{s.InvoiceNumber} ({s.PaymentMethod})",
                Amount = s.GrandTotal,
                TransactionDate = s.SaleDate
            })
            .ToListAsync();
    }

    public async Task<IEnumerable<LowStockProductDto>> GetLowStockProductsAsync()
    {
        return await _context.Products
            .AsNoTracking()
            .Where(p => p.CurrentStock > 0 && p.CurrentStock <= p.MinimumStockLevel && !p.IsDeleted && p.IsActive)
            .OrderBy(p => p.CurrentStock)
            .ThenBy(p => p.ProductName)
            .Select(p => new LowStockProductDto
            {
                ProductId = p.ProductId,
                ProductCode = p.ProductCode,
                ProductName = p.ProductName,
                SKU = p.SKU,
                Brand = p.Brand,
                CategoryName = p.Category != null ? p.Category.CategoryName : string.Empty,
                Unit = p.Unit,
                PurchasePrice = p.PurchasePrice,
                SellingPrice = p.SellingPrice,
                CurrentStock = p.CurrentStock,
                MinimumStockLevel = p.MinimumStockLevel
            })
            .ToListAsync();
    }

    public async Task<IEnumerable<LowStockProductDto>> GetOutOfStockProductsAsync()
    {
        return await _context.Products
            .AsNoTracking()
            .Where(p => p.CurrentStock == 0 && !p.IsDeleted && p.IsActive)
            .OrderBy(p => p.ProductName)
            .Select(p => new LowStockProductDto
            {
                ProductId = p.ProductId,
                ProductCode = p.ProductCode,
                ProductName = p.ProductName,
                SKU = p.SKU,
                Brand = p.Brand,
                CategoryName = p.Category != null ? p.Category.CategoryName : string.Empty,
                Unit = p.Unit,
                PurchasePrice = p.PurchasePrice,
                SellingPrice = p.SellingPrice,
                CurrentStock = p.CurrentStock,
                MinimumStockLevel = p.MinimumStockLevel
            })
            .ToListAsync();
    }

    public async Task<IEnumerable<CategoryStockSummaryDto>> GetCategoryStockSummaryAsync()
    {
        var categories = await _context.Categories
            .AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.CategoryName)
            .Select(c => new { c.CategoryId, c.CategoryName })
            .ToListAsync();

        var grouped = await _context.Products
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.IsActive)
            .GroupBy(p => p.CategoryId)
            .Select(g => new
            {
                CategoryId = g.Key,
                ProductCount = g.Count(),
                TotalStock = g.Sum(p => p.CurrentStock),
                StockCostValue = g.Sum(p => p.PurchasePrice * p.CurrentStock),
                StockRetailValue = g.Sum(p => p.SellingPrice * p.CurrentStock)
            })
            .ToDictionaryAsync(x => x.CategoryId);

        return categories.Select(c =>
        {
            grouped.TryGetValue(c.CategoryId, out var agg);
            return new CategoryStockSummaryDto
            {
                CategoryId = c.CategoryId,
                CategoryName = c.CategoryName,
                ProductCount = agg?.ProductCount ?? 0,
                TotalStock = agg?.TotalStock ?? 0,
                StockCostValue = agg?.StockCostValue ?? 0m,
                StockRetailValue = agg?.StockRetailValue ?? 0m
            };
        });
    }
}
