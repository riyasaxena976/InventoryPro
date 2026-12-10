namespace InventoryPro.Domain.Entities;

public class DiscountCategory
{
    public Guid DiscountCategoryId { get; set; }
    public Guid DiscountId { get; set; }
    public Guid CategoryId { get; set; }

    // Navigation properties
    public virtual Discount? Discount { get; set; }
}
