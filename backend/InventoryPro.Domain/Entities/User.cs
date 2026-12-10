namespace InventoryPro.Domain.Entities;

public class User
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty; // Admin, Manager, Staff
    public string AccountStatus { get; set; } = "Active"; // Active, Inactive, Pending, Rejected
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
    public bool IsDeleted { get; set; }

    // Navigation properties
    public virtual ICollection<StaffDetail>? StaffDetails { get; set; }
    public virtual ICollection<ManagerDetail>? ManagerDetails { get; set; }
    public virtual ICollection<AuditLog>? AuditLogs { get; set; }
}
