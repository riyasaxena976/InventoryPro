namespace InventoryPro.Domain.Entities;

public class Expense
{
    public Guid ExpenseId { get; set; }
    public string Category { get; set; } = string.Empty; // Transport, Packaging, Maintenance, Utilities, Other
    public decimal Amount { get; set; }
    public string Description { get; set; } = string.Empty;
    public DateTime ExpenseDate { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
}
