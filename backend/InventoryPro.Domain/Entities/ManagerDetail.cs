namespace InventoryPro.Domain.Entities;

public class ManagerDetail
{
    public Guid ManagerDetailId { get; set; }
    public Guid UserId { get; set; }
    public string ManagerId { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string? PermissionLevel { get; set; }
    public DateTime RegistrationDate { get; set; }
    public string ApprovalStatus { get; set; } = "Pending"; // Pending, Approved, Rejected
    public Guid? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? RejectionReason { get; set; }
    public DateTime? RejectedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? DeactivatedAt { get; set; }

    // Navigation properties
    public virtual User? User { get; set; }
    public virtual User? ApprovedByUser { get; set; }
}
