namespace InventoryPro.Domain.Entities;

public class StockMovement
{
    public Guid StockMovementId { get; set; }
    public Guid ProductId { get; set; }
    public int PreviousQuantity { get; set; }
    public int QuantityChanged { get; set; }
    public int NewQuantity { get; set; }
    public string TransactionType { get; set; } = string.Empty; // In, Out, Adjustment, Transfer, Sale
    public string Reason { get; set; } = string.Empty;
    public string? ReferenceNumber { get; set; }
    public Guid UpdatedBy { get; set; }
    public DateTime CreatedAt { get; set; }

    // Navigation properties
    public virtual Product? Product { get; set; }
}
