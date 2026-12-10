namespace InventoryPro.Domain.Entities;

public class Sale
{
    public Guid SaleId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public Guid CustomerId { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime SaleDate { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal GrandTotal { get; set; }
    public string PaymentMethod { get; set; } = string.Empty; // Cash, UPI, QR, Card, Other
    public string PaymentStatus { get; set; } = "Pending"; // Pending, Completed, Failed, Refunded
    public string SaleStatus { get; set; } = "Completed"; // Completed, Cancelled, Refunded
    public Guid? AppliedDiscountId { get; set; }
    public string? AppliedDiscountName { get; set; }
    public string? ClientRequestId { get; set; }
    public Guid? CancelledBy { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancellationReason { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public virtual Customer? Customer { get; set; }
    public virtual User? CreatedByUser { get; set; }
    public virtual ICollection<SaleItem>? SaleItems { get; set; }
    public virtual ICollection<Payment>? Payments { get; set; }
}
