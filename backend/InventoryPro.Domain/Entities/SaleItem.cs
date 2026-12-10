namespace InventoryPro.Domain.Entities;

public class SaleItem
{
    public Guid SaleItemId { get; set; }
    public Guid SaleId { get; set; }
    public Guid ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal LineTotal { get; set; }

    // Navigation properties
    public virtual Sale? Sale { get; set; }
    public virtual Product? Product { get; set; }
}
