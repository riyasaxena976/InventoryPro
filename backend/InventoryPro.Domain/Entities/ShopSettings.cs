namespace InventoryPro.Domain.Entities;

public class ShopSettings
{
    public Guid ShopSettingsId { get; set; }
    public string ShopName { get; set; } = string.Empty;
    public string? OwnerName { get; set; }
    public string? AdministratorName { get; set; }
    public string? ShopLogoUrl { get; set; }
    public string ShopAddress { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? State { get; set; }
    public string? PinCode { get; set; }
    public string ContactNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? GSTIN { get; set; }
    public string Currency { get; set; } = "INR";
    public string? UPIMerchantId { get; set; }
    public string? UPIHandlePrefix { get; set; }
    public decimal DefaultGSTRate { get; set; } = 18;
    public int LowStockAlertThreshold { get; set; } = 10;
    public decimal PurchaseApprovalLimit { get; set; } = 50000;
    public DateTime UpdatedAt { get; set; }
    public Guid UpdatedBy { get; set; }
}
