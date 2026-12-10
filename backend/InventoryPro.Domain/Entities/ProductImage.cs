namespace InventoryPro.Domain.Entities;

public class ProductImage
{
    public Guid ProductImageId { get; set; }
    public Guid ProductId { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public bool IsPrimary { get; set; }
    public DateTime UploadedAt { get; set; }

    // Navigation properties
    public virtual Product? Product { get; set; }
}
