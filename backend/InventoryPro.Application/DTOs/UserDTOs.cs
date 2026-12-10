namespace InventoryPro.Application.DTOs;

public class LoginRequestDto
{
    public string Identifier { get; set; } = string.Empty; // Email, Username, Staff ID, or Manager ID
    public string Password { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
}

public class LoginResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? AccessToken { get; set; }
    public string? RefreshToken { get; set; }
    public UserDto? User { get; set; }
}

public class UserDto
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string AccountStatus { get; set; } = string.Empty;
    public StaffDetailDto? StaffDetail { get; set; }
    public ManagerDetailDto? ManagerDetail { get; set; }
}

public class StaffDetailDto
{
    public Guid StaffDetailId { get; set; }
    public string StaffId { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string? ProfilePhoto { get; set; }
    public DateTime RegistrationDate { get; set; }
    public string ApprovalStatus { get; set; } = string.Empty;
    public bool IsActive { get; set; }
}

public class ManagerDetailDto
{
    public Guid ManagerDetailId { get; set; }
    public string ManagerId { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public DateTime RegistrationDate { get; set; }
    public string ApprovalStatus { get; set; } = string.Empty;
    public bool IsActive { get; set; }
}

public class StaffRegistrationDto
{
    public string FullName { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string ConfirmPassword { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public string? ProfilePhoto { get; set; }
}

public class StaffRegistrationResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? StaffId { get; set; }
    public string? ManagerId { get; set; }
    public string? Role { get; set; }
    public DateTime? RegistrationDate { get; set; }
}

public class UserRegistrationDto
{
    public string FullName { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string ConfirmPassword { get; set; } = string.Empty;
    public string Role { get; set; } = "Staff"; // Manager or Staff
    public string Address { get; set; } = string.Empty;
    public string DepartmentOrDesignation { get; set; } = string.Empty;
}

public class ManagerRegistrationDto
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string ConfirmPassword { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
}

public class StaffApprovalDto
{
    public Guid StaffDetailId { get; set; }
    public bool Approve { get; set; }
    public string? RejectionReason { get; set; }
}

public class StaffApprovalListItemDto
{
    public Guid StaffDetailId { get; set; }
    public Guid UserId { get; set; }
    public string StaffId { get; set; } = string.Empty;
    public string Role { get; set; } = "Staff";
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string MobileNumber { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public DateTime RegistrationDate { get; set; }
    public string ApprovalStatus { get; set; } = string.Empty;
    public string AccountStatus { get; set; } = string.Empty;
    public string? RejectionReason { get; set; }
    public bool IsActive { get; set; }
}
