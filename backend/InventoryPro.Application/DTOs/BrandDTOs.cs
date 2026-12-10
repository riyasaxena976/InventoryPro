namespace InventoryPro.Application.DTOs;

public class BrandDto
{
    public Guid BrandId { get; set; }
    public string BrandName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public int ProductCount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateBrandDto
{
    public string BrandName { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class UpdateBrandDto
{
    public Guid BrandId { get; set; }
    public string BrandName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}
