namespace InventoryPro.Domain.Entities;

public class Discount
{
    public Guid DiscountId { get; set; }
    public string OfferName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string DiscountType { get; set; } = string.Empty; // Percentage, FixedAmount
    public decimal DiscountValue { get; set; }
    public string DiscountScope { get; set; } = string.Empty; // EntireBill, SelectedProducts, SelectedCategories
    public decimal? MinimumBillAmount { get; set; }
    public decimal? MaximumDiscount { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int? UsageLimit { get; set; }
    public int UsedCount { get; set; }
    public string Status { get; set; } = "Draft"; // Draft, Scheduled, Active, Expired
    public bool IsActive { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    // Navigation properties
    public virtual ICollection<DiscountProduct>? DiscountProducts { get; set; }
    public virtual ICollection<DiscountCategory>? DiscountCategories { get; set; }
}
