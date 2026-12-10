namespace InventoryPro.Domain.Entities;

public class PurchaseOrder
{
    public Guid PurchaseOrderId { get; set; }
    public string PONumber { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public DateTime OrderDate { get; set; }
    public DateTime ExpectedDeliveryDate { get; set; }
    public DateTime? ActualDeliveryDate { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal GrandTotal { get; set; }
    public string OrderStatus { get; set; } = "Pending"; // Pending, Approved, Received, Cancelled
    public string PaymentStatus { get; set; } = "Pending"; // Pending, Partial, Paid
    public string? Notes { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public virtual Supplier? Supplier { get; set; }
    public virtual ICollection<PurchaseOrderItem>? PurchaseOrderItems { get; set; }
}
