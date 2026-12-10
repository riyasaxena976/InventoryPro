namespace InventoryPro.Domain.Entities;

public class DiscountProduct
{
    public Guid DiscountProductId { get; set; }
    public Guid DiscountId { get; set; }
    public Guid ProductId { get; set; }

    // Navigation properties
    public virtual Discount? Discount { get; set; }
}
