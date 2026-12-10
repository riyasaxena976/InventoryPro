namespace InventoryPro.Domain.Entities;

public class Product
{
    public Guid ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty; // Auto-generated unique ID (e.g. PRD-0001)
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public Guid? BrandId { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string SizeOrWeight { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal PurchasePrice { get; set; }
    public decimal MRP { get; set; }
    public decimal SellingPrice { get; set; }
    public int InitialStock { get; set; }
    public int CurrentStock { get; set; }
    public int MinimumStockLevel { get; set; }
    public string Unit { get; set; } = "Piece"; // Piece, Kg, Liter, etc.
    public decimal GstRate { get; set; } = 18; // Default GST
    public string Barcode { get; set; } = string.Empty;
    public string? BatchNumber { get; set; }
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public Guid CreatedBy { get; set; }
    public Guid? UpdatedBy { get; set; }
    public DateTime? DeletedAt { get; set; }
    public bool IsDeleted { get; set; }

    // Navigation properties
    public virtual Category? Category { get; set; }
    public virtual Brand? BrandEntity { get; set; }
    public virtual ICollection<ProductImage>? ProductImages { get; set; }
    public virtual ICollection<StockMovement>? StockMovements { get; set; }
    public virtual ICollection<SaleItem>? SaleItems { get; set; }
    public virtual ICollection<PurchaseOrderItem>? PurchaseOrderItems { get; set; }
}
