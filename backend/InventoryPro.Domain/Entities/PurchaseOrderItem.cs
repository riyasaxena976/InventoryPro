namespace InventoryPro.Domain.Entities;

public class PurchaseOrderItem
{
    public Guid PurchaseOrderItemId { get; set; }
    public Guid PurchaseOrderId { get; set; }
    public Guid ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal LineTotal { get; set; }
    public int ReceivedQuantity { get; set; } = 0;

    // Navigation properties
    public virtual PurchaseOrder? PurchaseOrder { get; set; }
    public virtual Product? Product { get; set; }
}
