namespace InventoryPro.Domain.Entities;

public class StaffDetail
{
    public Guid StaffDetailId { get; set; }
    public Guid UserId { get; set; }
    public string StaffId { get; set; } = string.Empty; // Auto-generated unique ID
    public string Designation { get; set; } = string.Empty; // Billing Staff, Inventory Assistant, Sales Staff
    public string Address { get; set; } = string.Empty;
    public string? ProfilePhoto { get; set; }
    public DateTime RegistrationDate { get; set; }
    public string ApprovalStatus { get; set; } = "Pending"; // Pending, Approved, Rejected
    public Guid? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? RejectionReason { get; set; }
    public DateTime? RejectedAt { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? DeactivatedAt { get; set; }

    // Navigation properties
    public virtual User? User { get; set; }
    public virtual User? ApprovedByUser { get; set; }
}
