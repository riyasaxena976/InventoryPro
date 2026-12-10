using System.Data;
using System.Text;
using InventoryPro.Application.DTOs;
using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class PaymentService : IPaymentService
{
    private readonly InventoryProDbContext _context;

    public PaymentService(InventoryProDbContext context)
    {
        _context = context;
    }

    public async Task<SaleResponseDto> ProcessBillingAsync(CreateSaleDto createSaleDto, Guid createdBy)
    {
        if (createSaleDto.Items == null || createSaleDto.Items.Count == 0)
            return new SaleResponseDto { Success = false, Message = "Cart cannot be empty." };

        // Idempotency check to prevent duplicate stock deduction
        if (!string.IsNullOrWhiteSpace(createSaleDto.ClientRequestId))
        {
            var existingSale = await _context.Sales
                .FirstOrDefaultAsync(s => s.ClientRequestId == createSaleDto.ClientRequestId);
            if (existingSale != null)
            {
                var existingInvoice = await GetInvoiceAsync(existingSale.InvoiceNumber);
                return new SaleResponseDto
                {
                    Success = true,
                    Message = "Sale already processed.",
                    Invoice = existingInvoice
                };
            }
        }

        using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        try
        {
            var now = DateTime.UtcNow;

            // Find or create customer
            Customer? customer = null;
            if (createSaleDto.CustomerId.HasValue && createSaleDto.CustomerId.Value != Guid.Empty)
                customer = await _context.Customers.FindAsync(createSaleDto.CustomerId.Value);

            if (customer == null)
            {
                var mobile = (createSaleDto.CustomerMobile ?? string.Empty).Trim();
                var name = string.IsNullOrWhiteSpace(createSaleDto.CustomerName)
                    ? "Walk-in Customer"
                    : createSaleDto.CustomerName.Trim();

                if (!string.IsNullOrEmpty(mobile))
                    customer = await _context.Customers.FirstOrDefaultAsync(c => c.MobileNumber == mobile);

                if (customer == null)
                {
                    customer = new Customer
                    {
                        CustomerId = Guid.NewGuid(),
                        CustomerName = name,
                        MobileNumber = mobile,
                        Email = createSaleDto.CustomerEmail,
                        IsGuest = string.IsNullOrEmpty(mobile),
                        CreatedAt = now,
                        UpdatedAt = now
                    };
                    _context.Customers.Add(customer);
                }
                else if (!string.IsNullOrWhiteSpace(createSaleDto.CustomerName))
                {
                    customer.CustomerName = name;
                    customer.UpdatedAt = now;
                }
            }

            // Load active discounts to compute accurate item & bill discounts server-side
            var activeDiscounts = await _context.Discounts
                .Include(d => d.DiscountProducts)
                .Include(d => d.DiscountCategories)
                .Where(d => d.IsActive && d.StartDate <= now && d.EndDate >= now &&
                            (d.UsageLimit == null || d.UsedCount < d.UsageLimit))
                .ToListAsync();

            // Merge duplicate product lines in cart so stock validation is exact
            var groupedItems = createSaleDto.Items
                .GroupBy(i => i.ProductId)
                .Select(g => new { ProductId = g.Key, Quantity = g.Sum(x => x.Quantity) })
                .ToList();

            if (groupedItems.Any(i => i.Quantity <= 0))
                return new SaleResponseDto { Success = false, Message = "Quantity must be at least 1 for all items." };

            var invoiceNumber = await GenerateUniqueInvoiceNumberAsync(now);
            decimal subtotal = 0;
            decimal itemDiscountsTotal = 0;
            var saleItems = new List<SaleItem>();
            var productMap = new Dictionary<Guid, Product>();

            foreach (var reqItem in groupedItems)
            {
                var product = await _context.Products
                    .FirstOrDefaultAsync(p => p.ProductId == reqItem.ProductId && !p.IsDeleted && p.IsActive);

                if (product == null)
                    return new SaleResponseDto { Success = false, Message = "One or more selected products are unavailable." };

                if (product.CurrentStock < reqItem.Quantity)
                    return new SaleResponseDto
                    {
                        Success = false,
                        Message = $"Insufficient stock for {product.ProductName}. Available: {product.CurrentStock}, Requested: {reqItem.Quantity}"
                    };

                productMap[product.ProductId] = product;

                // Always fetch the latest selling price from database
                var unitPrice = product.SellingPrice;
                var lineSubtotal = reqItem.Quantity * unitPrice;

                // Best product/category-level active discount
                decimal bestItemDiscount = 0;
                foreach (var d in activeDiscounts)
                {
                    var appliesToItem =
                        (d.DiscountScope == "SelectedProducts" && d.DiscountProducts?.Any(dp => dp.ProductId == product.ProductId) == true) ||
                        (d.DiscountScope == "SelectedCategories" && d.DiscountCategories?.Any(dc => dc.CategoryId == product.CategoryId) == true);

                    if (!appliesToItem) continue;

                    decimal candidate = d.DiscountType == "Percentage"
                        ? Math.Round(lineSubtotal * (d.DiscountValue / 100m), 2)
                        : Math.Min(lineSubtotal, d.DiscountValue * reqItem.Quantity);

                    if (d.MaximumDiscount.HasValue && candidate > d.MaximumDiscount.Value)
                        candidate = d.MaximumDiscount.Value;

                    if (candidate > bestItemDiscount)
                        bestItemDiscount = candidate;
                }

                var lineTotal = Math.Max(0, lineSubtotal - bestItemDiscount);
                subtotal += lineSubtotal;
                itemDiscountsTotal += bestItemDiscount;

                saleItems.Add(new SaleItem
                {
                    SaleItemId = Guid.NewGuid(),
                    ProductId = product.ProductId,
                    Quantity = reqItem.Quantity,
                    UnitPrice = unitPrice,
                    DiscountAmount = bestItemDiscount,
                    TaxAmount = 0, // Selling Price is MRP-bounded retail price
                    LineTotal = lineTotal
                });

                // Atomic stock deduction
                var previousStock = product.CurrentStock;
                product.CurrentStock -= reqItem.Quantity;
                product.UpdatedAt = now;

                _context.StockMovements.Add(new StockMovement
                {
                    StockMovementId = Guid.NewGuid(),
                    ProductId = product.ProductId,
                    PreviousQuantity = previousStock,
                    QuantityChanged = -reqItem.Quantity,
                    NewQuantity = product.CurrentStock,
                    TransactionType = "Sale",
                    Reason = $"Billing Sale ({invoiceNumber})",
                    ReferenceNumber = invoiceNumber,
                    UpdatedBy = createdBy,
                    CreatedAt = now
                });
            }

            // Apply bill-level Admin discount if selected or eligible
            decimal billDiscountAmount = 0;
            string? appliedDiscountName = null;
            Guid? appliedDiscountId = null;

            var afterItemDiscounts = Math.Max(0, subtotal - itemDiscountsTotal);

            if (createSaleDto.AppliedDiscountId.HasValue)
            {
                var chosen = activeDiscounts.FirstOrDefault(d =>
                    d.DiscountId == createSaleDto.AppliedDiscountId.Value &&
                    d.DiscountScope == "EntireBill");

                if (chosen != null && (!chosen.MinimumBillAmount.HasValue || afterItemDiscounts >= chosen.MinimumBillAmount.Value))
                {
                    billDiscountAmount = chosen.DiscountType == "Percentage"
                        ? Math.Round(afterItemDiscounts * (chosen.DiscountValue / 100m), 2)
                        : Math.Min(afterItemDiscounts, chosen.DiscountValue);

                    if (chosen.MaximumDiscount.HasValue && billDiscountAmount > chosen.MaximumDiscount.Value)
                        billDiscountAmount = chosen.MaximumDiscount.Value;

                    chosen.UsedCount += 1;
                    appliedDiscountId = chosen.DiscountId;
                    appliedDiscountName = chosen.OfferName;
                }
            }
            else
            {
                // Auto-pick best active EntireBill discount if none explicitly chosen
                Discount? bestBillOffer = null;
                foreach (var d in activeDiscounts.Where(d => d.DiscountScope == "EntireBill"))
                {
                    if (d.MinimumBillAmount.HasValue && afterItemDiscounts < d.MinimumBillAmount.Value)
                        continue;

                    var candidate = d.DiscountType == "Percentage"
                        ? Math.Round(afterItemDiscounts * (d.DiscountValue / 100m), 2)
                        : Math.Min(afterItemDiscounts, d.DiscountValue);

                    if (d.MaximumDiscount.HasValue && candidate > d.MaximumDiscount.Value)
                        candidate = d.MaximumDiscount.Value;

                    if (candidate > billDiscountAmount)
                    {
                        billDiscountAmount = candidate;
                        bestBillOffer = d;
                    }
                }

                if (bestBillOffer != null)
                {
                    bestBillOffer.UsedCount += 1;
                    appliedDiscountId = bestBillOffer.DiscountId;
                    appliedDiscountName = bestBillOffer.OfferName;
                }
            }

            var totalDiscount = Math.Min(subtotal, itemDiscountsTotal + billDiscountAmount);
            var grandTotal = Math.Max(0, subtotal - totalDiscount);

            var sale = new Sale
            {
                SaleId = Guid.NewGuid(),
                InvoiceNumber = invoiceNumber,
                CustomerId = customer.CustomerId,
                CreatedBy = createdBy,
                SaleDate = now,
                SubTotal = subtotal,
                DiscountAmount = totalDiscount,
                TaxAmount = 0,
                GrandTotal = grandTotal,
                PaymentMethod = string.IsNullOrWhiteSpace(createSaleDto.PaymentMethod) ? "Cash" : createSaleDto.PaymentMethod.Trim(),
                PaymentStatus = "Completed",
                SaleStatus = "Completed",
                AppliedDiscountId = appliedDiscountId,
                AppliedDiscountName = appliedDiscountName,
                ClientRequestId = string.IsNullOrWhiteSpace(createSaleDto.ClientRequestId) ? null : createSaleDto.ClientRequestId.Trim(),
                Notes = createSaleDto.Notes,
                CreatedAt = now,
                UpdatedAt = now,
                SaleItems = saleItems
            };

            _context.Sales.Add(sale);

            _context.Payments.Add(new Payment
            {
                PaymentId = Guid.NewGuid(),
                SaleId = sale.SaleId,
                Amount = grandTotal,
                PaymentMethod = sale.PaymentMethod,
                PaymentStatus = "Completed",
                TransactionId = $"TXN-{now:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
                PaymentDate = now,
                CreatedAt = now
            });

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            var invoiceDto = await GetInvoiceAsync(sale.InvoiceNumber);
            var invoiceHtml = await GenerateInvoiceHtmlAsync(sale, customer, saleItems, productMap, invoiceDto);

            return new SaleResponseDto
            {
                Success = true,
                Message = "Bill generated and stock updated successfully.",
                Invoice = invoiceDto,
                InvoiceHtml = invoiceHtml,
                Sale = new SaleDto
                {
                    SaleId = sale.SaleId,
                    InvoiceNumber = sale.InvoiceNumber,
                    CustomerName = customer.CustomerName,
                    CustomerMobile = customer.MobileNumber,
                    CreatedBy = sale.CreatedBy,
                    StaffName = invoiceDto?.StaffName ?? string.Empty,
                    StaffCode = invoiceDto?.StaffId ?? string.Empty,
                    SaleDate = sale.SaleDate,
                    SubTotal = sale.SubTotal,
                    DiscountAmount = sale.DiscountAmount,
                    TaxAmount = sale.TaxAmount,
                    GrandTotal = sale.GrandTotal,
                    PaymentMethod = sale.PaymentMethod,
                    PaymentStatus = sale.PaymentStatus,
                    SaleStatus = sale.SaleStatus,
                    AppliedDiscountName = sale.AppliedDiscountName,
                    Items = invoiceDto?.Items ?? new List<SaleItemDetailDto>()
                }
            };
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();
            return new SaleResponseDto
            {
                Success = false,
                Message = $"Error processing sale: {ex.Message}"
            };
        }
    }

    public async Task<InvoiceDto?> GetInvoiceAsync(string invoiceNumber)
    {
        var sale = await _context.Sales
            .AsNoTracking()
            .Include(s => s.Customer)
            .Include(s => s.CreatedByUser)
                .ThenInclude(u => u!.StaffDetails)
            .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Product)
            .FirstOrDefaultAsync(s => s.InvoiceNumber == invoiceNumber);

        if (sale == null)
            return null;

        var shopSettings = await _context.ShopSettings.FirstOrDefaultAsync();
        var staffCode = sale.CreatedByUser?.StaffDetails?.FirstOrDefault()?.StaffId
            ?? sale.CreatedByUser?.Username
            ?? "STAFF";

        var items = sale.SaleItems?.Select(si => new SaleItemDetailDto
        {
            ProductId = si.ProductId,
            ProductCode = si.Product?.ProductCode ?? string.Empty,
            ProductName = si.Product?.ProductName ?? string.Empty,
            SKU = si.Product?.SKU ?? string.Empty,
            Brand = si.Product?.Brand ?? string.Empty,
            SizeOrWeight = si.Product?.SizeOrWeight ?? string.Empty,
            Quantity = si.Quantity,
            UnitPrice = si.UnitPrice,
            DiscountAmount = si.DiscountAmount,
            TaxAmount = si.TaxAmount,
            LineTotal = si.LineTotal,
            GstRate = si.Product?.GstRate ?? 0
        }).ToList() ?? new List<SaleItemDetailDto>();

        return new InvoiceDto
        {
            SaleId = sale.SaleId,
            InvoiceNumber = sale.InvoiceNumber,
            ShopName = shopSettings?.ShopName ?? "InventoryPro Store",
            ShopAddress = shopSettings?.ShopAddress,
            ShopContact = shopSettings?.ContactNumber,
            GSTIN = shopSettings?.GSTIN,
            InvoiceDate = sale.SaleDate,
            CustomerName = sale.Customer?.CustomerName ?? "Walk-in Customer",
            CustomerPhone = sale.Customer?.MobileNumber,
            StaffName = sale.CreatedByUser?.FullName ?? "Billing Staff",
            StaffId = staffCode,
            Items = items,
            SubTotal = sale.SubTotal,
            DiscountAmount = sale.DiscountAmount,
            TaxAmount = sale.TaxAmount,
            GrandTotal = sale.GrandTotal,
            PaymentMethod = sale.PaymentMethod,
            SaleStatus = sale.SaleStatus,
            AppliedDiscountName = sale.AppliedDiscountName
        };
    }

    public async Task<IEnumerable<SaleDto>> GetSalesHistoryAsync(Guid? staffUserId = null, int count = 100)
    {
        var query = _context.Sales
            .AsNoTracking()
            .Include(s => s.Customer)
            .Include(s => s.CreatedByUser)
                .ThenInclude(u => u!.StaffDetails)
            .Include(s => s.SaleItems!)
                .ThenInclude(si => si.Product)
            .AsQueryable();

        if (staffUserId.HasValue)
            query = query.Where(s => s.CreatedBy == staffUserId.Value);

        var sales = await query
            .OrderByDescending(s => s.SaleDate)
            .Take(count)
            .ToListAsync();

        return sales.Select(s => new SaleDto
        {
            SaleId = s.SaleId,
            InvoiceNumber = s.InvoiceNumber,
            CustomerName = s.Customer?.CustomerName ?? "Walk-in Customer",
            CustomerMobile = s.Customer?.MobileNumber ?? string.Empty,
            CreatedBy = s.CreatedBy,
            StaffName = s.CreatedByUser?.FullName ?? "Staff",
            StaffCode = s.CreatedByUser?.StaffDetails?.FirstOrDefault()?.StaffId ?? s.CreatedByUser?.Username ?? string.Empty,
            SaleDate = s.SaleDate,
            SubTotal = s.SubTotal,
            DiscountAmount = s.DiscountAmount,
            TaxAmount = s.TaxAmount,
            GrandTotal = s.GrandTotal,
            PaymentMethod = s.PaymentMethod,
            PaymentStatus = s.PaymentStatus,
            SaleStatus = s.SaleStatus,
            AppliedDiscountName = s.AppliedDiscountName,
            CancellationReason = s.CancellationReason,
            Items = s.SaleItems?.Select(si => new SaleItemDetailDto
            {
                ProductId = si.ProductId,
                ProductCode = si.Product?.ProductCode ?? string.Empty,
                ProductName = si.Product?.ProductName ?? string.Empty,
                SKU = si.Product?.SKU ?? string.Empty,
                Brand = si.Product?.Brand ?? string.Empty,
                SizeOrWeight = si.Product?.SizeOrWeight ?? string.Empty,
                Quantity = si.Quantity,
                UnitPrice = si.UnitPrice,
                DiscountAmount = si.DiscountAmount,
                TaxAmount = si.TaxAmount,
                LineTotal = si.LineTotal,
                GstRate = si.Product?.GstRate ?? 0
            }).ToList() ?? new List<SaleItemDetailDto>()
        });
    }

    public async Task<(bool success, string message)> CancelSaleAsync(Guid saleId, Guid cancelledBy, string reason)
    {
        using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            var sale = await _context.Sales
                .Include(s => s.SaleItems)
                .FirstOrDefaultAsync(s => s.SaleId == saleId);

            if (sale == null)
                return (false, "Invoice not found.");

            if (sale.SaleStatus != "Completed")
                return (false, $"Cannot cancel invoice in '{sale.SaleStatus}' status.");

            var now = DateTime.UtcNow;

            if (sale.SaleItems != null)
            {
                foreach (var item in sale.SaleItems)
                {
                    var product = await _context.Products.FirstOrDefaultAsync(p => p.ProductId == item.ProductId);
                    if (product != null)
                    {
                        var prev = product.CurrentStock;
                        product.CurrentStock += item.Quantity;
                        product.UpdatedAt = now;

                        _context.StockMovements.Add(new StockMovement
                        {
                            StockMovementId = Guid.NewGuid(),
                            ProductId = product.ProductId,
                            PreviousQuantity = prev,
                            QuantityChanged = item.Quantity,
                            NewQuantity = product.CurrentStock,
                            TransactionType = "Return",
                            Reason = $"Refund/Cancellation ({sale.InvoiceNumber}): {reason}",
                            ReferenceNumber = sale.InvoiceNumber,
                            UpdatedBy = cancelledBy,
                            CreatedAt = now
                        });
                    }
                }
            }

            sale.SaleStatus = "Refunded";
            sale.PaymentStatus = "Refunded";
            sale.CancelledBy = cancelledBy;
            sale.CancelledAt = now;
            sale.CancellationReason = string.IsNullOrWhiteSpace(reason) ? "Approved Cancellation" : reason.Trim();
            sale.UpdatedAt = now;

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return (true, "Invoice cancelled/refunded and stock restored successfully.");
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();
            return (false, $"Failed to cancel invoice: {ex.Message}");
        }
    }

    public async Task<bool> GenerateQRCodeAsync(decimal amount)
    {
        return await Task.FromResult(amount > 0);
    }

    private async Task<string> GenerateUniqueInvoiceNumberAsync(DateTime now)
    {
        var count = await _context.Sales.CountAsync() + 1;
        var inv = $"INV-{now:yyyyMMdd}-{count.ToString().PadLeft(4, '0')}";
        while (await _context.Sales.AnyAsync(s => s.InvoiceNumber == inv))
        {
            count++;
            inv = $"INV-{now:yyyyMMdd}-{count.ToString().PadLeft(4, '0')}";
        }
        return inv;
    }

    private async Task<string> GenerateInvoiceHtmlAsync(
        Sale sale,
        Customer customer,
        List<SaleItem> saleItems,
        Dictionary<Guid, Product> productMap,
        InvoiceDto? invoiceDto)
    {
        var shopSettings = await _context.ShopSettings.FirstOrDefaultAsync();

        var html = new StringBuilder();
        html.Append($@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; color: #10264D; }}
        .invoice {{ max-width: 800px; margin: 0 auto; padding: 24px; border: 1px solid #DCE6F5; }}
        .header {{ text-align: center; margin-bottom: 20px; border-bottom: 2px solid #082B63; padding-bottom: 12px; }}
        .header h1 {{ margin: 0; color: #082B63; }}
        .meta {{ display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 13px; }}
        table {{ width: 100%; border-collapse: collapse; margin-bottom: 16px; }}
        th, td {{ padding: 10px; text-align: left; border-bottom: 1px solid #DCE6F5; font-size: 13px; }}
        th {{ background-color: #082B63; color: white; }}
        .total-row {{ font-weight: bold; background-color: #F4F7FC; }}
        .footer {{ text-align: center; margin-top: 20px; color: #64748B; font-size: 12px; }}
    </style>
</head>
<body>
    <div class='invoice'>
        <div class='header'>
            <h1>{shopSettings?.ShopName ?? "InventoryPro Store"}</h1>
            <p>{shopSettings?.ShopAddress ?? ""}</p>
            <p>GSTIN: {shopSettings?.GSTIN ?? ""} | Phone: {shopSettings?.ContactNumber ?? ""}</p>
        </div>
        <div class='meta'>
            <div>
                <p><strong>Invoice No:</strong> {sale.InvoiceNumber}</p>
                <p><strong>Date & Time:</strong> {sale.SaleDate.ToLocalTime():dd/MM/yyyy hh:mm tt}</p>
                <p><strong>Payment Method:</strong> {sale.PaymentMethod}</p>
            </div>
            <div>
                <p><strong>Customer:</strong> {customer.CustomerName}</p>
                <p><strong>Mobile:</strong> {(string.IsNullOrEmpty(customer.MobileNumber) ? "-" : customer.MobileNumber)}</p>
                <p><strong>Billed By:</strong> {invoiceDto?.StaffName} ({invoiceDto?.StaffId})</p>
            </div>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Product ID</th>
                    <th>Product Name</th>
                    <th>Qty</th>
                    <th>Selling Price</th>
                    <th>Discount</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>");

        foreach (var item in saleItems)
        {
            var prod = productMap.GetValueOrDefault(item.ProductId);
            html.Append($@"
                <tr>
                    <td>{prod?.ProductCode}</td>
                    <td>{prod?.ProductName} ({prod?.Brand})</td>
                    <td>{item.Quantity}</td>
                    <td>₹{item.UnitPrice:F2}</td>
                    <td>₹{item.DiscountAmount:F2}</td>
                    <td>₹{item.LineTotal:F2}</td>
                </tr>");
        }

        html.Append($@"
            </tbody>
        </table>
        <table>
            <tr class='total-row'><td>Subtotal</td><td>₹{sale.SubTotal:F2}</td></tr>
            <tr class='total-row'><td>Total Discount {(string.IsNullOrEmpty(sale.AppliedDiscountName) ? "" : $"({sale.AppliedDiscountName})")}</td><td>-₹{sale.DiscountAmount:F2}</td></tr>
            <tr class='total-row'><td><strong>Grand Total</strong></td><td><strong>₹{sale.GrandTotal:F2}</strong></td></tr>
        </table>
        <div class='footer'>
            <p>Thank you for shopping with InventoryPro!</p>
        </div>
    </div>
</body>
</html>");

        return html.ToString();
    }
}
