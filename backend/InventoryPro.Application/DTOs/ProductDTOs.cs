namespace InventoryPro.Application.DTOs;

public class ProductDto
{
    public Guid ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public Guid? BrandId { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string SizeOrWeight { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal PurchasePrice { get; set; }
    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public decimal ProfitMargin { get; set; }
    public decimal ProfitMarginPercent { get; set; }
    public int CurrentStock { get; set; }
    public int MinimumStockLevel { get; set; }
    public string Unit { get; set; } = string.Empty;
    public decimal GstRate { get; set; }
    public string Barcode { get; set; } = string.Empty;
    public string? BatchNumber { get; set; }
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? PrimaryImageUrl { get; set; }
    public List<string>? ImageUrls { get; set; }
}

/// <summary>
/// Restricted product view for Billing Staff - excludes PurchasePrice and ProfitMargin.
/// </summary>
public class StaffProductDto
{
    public Guid ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string SizeOrWeight { get; set; } = string.Empty;
    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public int CurrentStock { get; set; }
    public string Unit { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public string? PrimaryImageUrl { get; set; }
    public List<string>? ImageUrls { get; set; }
}

public class CreateProductDto
{
    public string? ProductCode { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string? SKU { get; set; }
    public Guid CategoryId { get; set; }
    public Guid? BrandId { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string SizeOrWeight { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal PurchasePrice { get; set; }
    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public int InitialStock { get; set; }
    public int MinimumStockLevel { get; set; } = 10;
    public string Unit { get; set; } = "Piece";
    public decimal GstRate { get; set; } = 0;
    public string? Barcode { get; set; }
    public string? BatchNumber { get; set; }
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public List<string>? ImageUrls { get; set; }
}

public class UpdateProductDto
{
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public Guid? BrandId { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string SizeOrWeight { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal PurchasePrice { get; set; }
    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public int? CurrentStock { get; set; }
    public int MinimumStockLevel { get; set; }
    public string Unit { get; set; } = string.Empty;
    public decimal GstRate { get; set; }
    public string? Barcode { get; set; }
    public string? BatchNumber { get; set; }
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsActive { get; set; } = true;
    public List<string>? ImageUrls { get; set; }
}

public class StockAdjustmentDto
{
    public string TransactionType { get; set; } = "In"; // In, Out, Adjustment
    public int Quantity { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? ReferenceNumber { get; set; }
}

public class StockMovementDto
{
    public Guid StockMovementId { get; set; }
    public Guid ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public int PreviousQuantity { get; set; }
    public int QuantityChanged { get; set; }
    public int NewQuantity { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string? ReferenceNumber { get; set; }
    public string UpdatedByName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
