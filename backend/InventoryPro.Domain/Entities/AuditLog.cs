namespace InventoryPro.Domain.Entities;

public class AuditLog
{
    public Guid AuditLogId { get; set; }
    public Guid UserId { get; set; }
    public string Action { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public string? AffectedRecordId { get; set; }
    public string? PreviousValue { get; set; }
    public string? NewValue { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? IPAddress { get; set; }

    // Navigation properties
    public virtual User? User { get; set; }
}
