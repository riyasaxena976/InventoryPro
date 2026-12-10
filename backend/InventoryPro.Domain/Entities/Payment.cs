namespace InventoryPro.Domain.Entities;

public class Payment
{
    public Guid PaymentId { get; set; }
    public Guid SaleId { get; set; }
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = string.Empty; // Cash, UPI, Card
    public string PaymentStatus { get; set; } = "Completed"; // Completed, Failed, Pending
    public string? TransactionId { get; set; }
    public string? RazorpayOrderId { get; set; }
    public string? RazorpayPaymentId { get; set; }
    public DateTime PaymentDate { get; set; }
    public DateTime CreatedAt { get; set; }

    // Navigation properties
    public virtual Sale? Sale { get; set; }
}
