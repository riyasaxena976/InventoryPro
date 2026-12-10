namespace InventoryPro.Domain.Entities;

public class ApprovalRequest
{
    public Guid ApprovalRequestId { get; set; }
    public string RequestType { get; set; } = string.Empty; // PriceChange, HighValuePurchase, ProductDeletion, StockAdjustment
    public Guid RequestedBy { get; set; }
    public string? RelatedEntityId { get; set; }
    public string RequestData { get; set; } = string.Empty; // JSON
    public string Status { get; set; } = "Pending"; // Pending, Approved, Rejected
    public Guid? ReviewedBy { get; set; }
    public string? ReviewRemarks { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
}
