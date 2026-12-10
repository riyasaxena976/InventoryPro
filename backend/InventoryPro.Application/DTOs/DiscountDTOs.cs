namespace InventoryPro.Application.DTOs;

public class DiscountDto
{
    public Guid DiscountId { get; set; }
    public string OfferName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string DiscountType { get; set; } = "Percentage"; // Percentage, FixedAmount
    public decimal DiscountValue { get; set; }
    public string DiscountScope { get; set; } = "EntireBill"; // EntireBill, SelectedProducts, SelectedCategories
    public decimal? MinimumBillAmount { get; set; }
    public decimal? MaximumDiscount { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int? UsageLimit { get; set; }
    public int UsedCount { get; set; }
    public string Status { get; set; } = "Active";
    public bool IsActive { get; set; }
    public List<Guid> ProductIds { get; set; } = new();
    public List<string> ProductNames { get; set; } = new();
    public List<Guid> CategoryIds { get; set; } = new();
    public List<string> CategoryNames { get; set; } = new();
    public DateTime CreatedAt { get; set; }
}

public class CreateDiscountDto
{
    public string OfferName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string DiscountType { get; set; } = "Percentage";
    public decimal DiscountValue { get; set; }
    public string DiscountScope { get; set; } = "EntireBill";
    public decimal? MinimumBillAmount { get; set; }
    public decimal? MaximumDiscount { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int? UsageLimit { get; set; }
    public bool IsActive { get; set; } = true;
    public List<Guid> ProductIds { get; set; } = new();
    public List<Guid> CategoryIds { get; set; } = new();
}

public class UpdateDiscountDto : CreateDiscountDto
{
    public Guid DiscountId { get; set; }
}
