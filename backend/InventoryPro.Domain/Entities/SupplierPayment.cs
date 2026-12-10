namespace InventoryPro.Domain.Entities;

public class SupplierPayment
{
    public Guid SupplierPaymentId { get; set; }
    public Guid SupplierId { get; set; }
    public Guid? PurchaseOrderId { get; set; }
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = string.Empty;
    public DateTime PaymentDate { get; set; }
    public string? TransactionId { get; set; }
    public string PaymentStatus { get; set; } = "Completed";
    public DateTime CreatedAt { get; set; }

    // Navigation properties
    public virtual Supplier? Supplier { get; set; }
}
