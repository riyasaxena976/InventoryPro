namespace InventoryPro.Application.DTOs;

public class SaleItemDetailDto
{
    public Guid ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public string SizeOrWeight { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal LineTotal { get; set; }
    public decimal GstRate { get; set; }
}

public class CreateSaleDto
{
    public Guid? CustomerId { get; set; }
    public string CustomerName { get; set; } = "Walk-in Customer";
    public string CustomerMobile { get; set; } = string.Empty;
    public string? CustomerEmail { get; set; }
    public List<SaleItemDetailDto> Items { get; set; } = new();
    public decimal DiscountAmount { get; set; }
    public Guid? AppliedDiscountId { get; set; }
    public string PaymentMethod { get; set; } = "Cash"; // Cash, UPI, QR, Card
    public string? ClientRequestId { get; set; }
    public string? Notes { get; set; }
}

public class SaleResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public SaleDto? Sale { get; set; }
    public InvoiceDto? Invoice { get; set; }
    public string? InvoiceHtml { get; set; }
}

public class SaleDto
{
    public Guid SaleId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerMobile { get; set; } = string.Empty;
    public Guid CreatedBy { get; set; }
    public string StaffName { get; set; } = string.Empty;
    public string StaffCode { get; set; } = string.Empty;
    public DateTime SaleDate { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal GrandTotal { get; set; }
    public string PaymentMethod { get; set; } = string.Empty;
    public string PaymentStatus { get; set; } = string.Empty;
    public string SaleStatus { get; set; } = "Completed";
    public string? AppliedDiscountName { get; set; }
    public string? CancellationReason { get; set; }
    public List<SaleItemDetailDto> Items { get; set; } = new();
}

public class InvoiceDto
{
    public Guid SaleId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public string ShopName { get; set; } = string.Empty;
    public string? ShopAddress { get; set; }
    public string? ShopContact { get; set; }
    public string? GSTIN { get; set; }
    public DateTime InvoiceDate { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string? CustomerPhone { get; set; }
    public string StaffName { get; set; } = string.Empty;
    public string StaffId { get; set; } = string.Empty;
    public List<SaleItemDetailDto> Items { get; set; } = new();
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal GrandTotal { get; set; }
    public string PaymentMethod { get; set; } = string.Empty;
    public string SaleStatus { get; set; } = "Completed";
    public string? AppliedDiscountName { get; set; }
}

public class CancelSaleDto
{
    public string Reason { get; set; } = string.Empty;
}
