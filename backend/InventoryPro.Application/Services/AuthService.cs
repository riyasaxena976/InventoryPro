using InventoryPro.Application.DTOs;
using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class AuthService : IAuthService
{
    private readonly InventoryProDbContext _context;
    private readonly ITokenService _tokenService;

    public AuthService(InventoryProDbContext context, ITokenService tokenService)
    {
        _context = context;
        _tokenService = tokenService;
    }

    public async Task<LoginResponseDto> LoginAsync(LoginRequestDto request)
    {
        var identifier = (request.Identifier ?? string.Empty).Trim();
        var role = (request.Role ?? string.Empty).Trim();

        if (string.IsNullOrEmpty(identifier) || string.IsNullOrEmpty(request.Password) || string.IsNullOrEmpty(role))
        {
            return new LoginResponseDto
            {
                Success = false,
                Message = "Please enter your credentials and select a role."
            };
        }

        var user = await _context.Users
            .Include(u => u.StaffDetails)
            .Include(u => u.ManagerDetails)
            .FirstOrDefaultAsync(u =>
                !u.IsDeleted &&
                u.Role == role &&
                (u.Email == identifier ||
                 u.Username == identifier ||
                 (u.StaffDetails != null && u.StaffDetails.Any(sd => sd.StaffId == identifier)) ||
                 (u.ManagerDetails != null && u.ManagerDetails.Any(md => md.ManagerId == identifier))));

        if (user == null)
        {
            return new LoginResponseDto
            {
                Success = false,
                Message = "Invalid credentials or role"
            };
        }

        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return new LoginResponseDto
            {
                Success = false,
                Message = "Invalid credentials"
            };
        }

        if (user.AccountStatus != "Active")
        {
            var message = user.AccountStatus switch
            {
                "Pending" => "Your account is awaiting Admin approval.",
                "Rejected" => "Your registration request has been rejected. Please contact the Admin.",
                "Inactive" => "Your account is currently inactive. Please contact the Admin.",
                _ => "Your account is not active."
            };

            return new LoginResponseDto
            {
                Success = false,
                Message = message
            };
        }

        if (user.Role == "Staff")
        {
            var staffDetail = user.StaffDetails?.FirstOrDefault();
            if (staffDetail == null || staffDetail.ApprovalStatus != "Approved" || !staffDetail.IsActive)
            {
                var message = staffDetail?.ApprovalStatus switch
                {
                    "Pending" => "Your account is awaiting Admin approval.",
                    "Rejected" => "Your registration request has been rejected. Please contact the Admin.",
                    _ => "Your account is currently inactive. Please contact the Admin."
                };

                return new LoginResponseDto
                {
                    Success = false,
                    Message = message
                };
            }
        }
        else if (user.Role == "Manager")
        {
            var managerDetail = user.ManagerDetails?.FirstOrDefault();
            if (managerDetail == null || managerDetail.ApprovalStatus != "Approved" || !managerDetail.IsActive)
            {
                var message = managerDetail?.ApprovalStatus switch
                {
                    "Pending" => "Your account is awaiting Admin approval.",
                    "Rejected" => "Your registration request has been rejected. Please contact the Admin.",
                    _ => "Your account is currently inactive. Please contact the Admin."
                };

                return new LoginResponseDto
                {
                    Success = false,
                    Message = message
                };
            }
        }

        var accessToken = _tokenService.GenerateAccessToken(user.UserId.ToString(), user.Email, user.Role);
        var refreshToken = _tokenService.GenerateRefreshToken();

        return new LoginResponseDto
        {
            Success = true,
            Message = "Login successful",
            AccessToken = accessToken,
            RefreshToken = refreshToken,
            User = MapToUserDto(user)
        };
    }

    public async Task<StaffRegistrationResponseDto> RegisterStaffAsync(StaffRegistrationDto request)
    {
        return await RegisterUserAsync(new UserRegistrationDto
        {
            FullName = request.FullName,
            MobileNumber = request.MobileNumber,
            Email = request.Email,
            Username = request.Username,
            Password = request.Password,
            ConfirmPassword = request.ConfirmPassword,
            Role = "Staff",
            Address = request.Address,
            DepartmentOrDesignation = string.IsNullOrWhiteSpace(request.Designation) ? "Billing Staff" : request.Designation
        });
    }

    public async Task<StaffRegistrationResponseDto> RegisterUserAsync(UserRegistrationDto request)
    {
        var role = (request.Role ?? "Staff").Trim();
        if (role != "Staff" && role != "Manager")
        {
            return new StaffRegistrationResponseDto
            {
                Success = false,
                Message = "Only Manager and Billing Staff registrations are permitted."
            };
        }

        if (string.IsNullOrWhiteSpace(request.FullName) ||
            string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.MobileNumber) ||
            string.IsNullOrWhiteSpace(request.Password))
        {
            return new StaffRegistrationResponseDto
            {
                Success = false,
                Message = "Please fill in all required fields."
            };
        }

        if (request.Password != request.ConfirmPassword)
        {
            return new StaffRegistrationResponseDto
            {
                Success = false,
                Message = "Passwords do not match"
            };
        }

        var email = request.Email.Trim().ToLowerInvariant();
        var username = string.IsNullOrWhiteSpace(request.Username)
            ? email.Split('@')[0]
            : request.Username.Trim();

        var existingUser = await _context.Users
            .FirstOrDefaultAsync(u =>
                (u.Email.ToLower() == email || u.Username.ToLower() == username.ToLower()) && !u.IsDeleted);

        if (existingUser != null)
        {
            return new StaffRegistrationResponseDto
            {
                Success = false,
                Message = "Email or Username is already registered"
            };
        }

        var now = DateTime.UtcNow;
        var userId = Guid.NewGuid();
        var user = new User
        {
            UserId = userId,
            FullName = request.FullName.Trim(),
            Email = email,
            MobileNumber = request.MobileNumber.Trim(),
            Username = username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = role,
            AccountStatus = "Pending",
            CreatedAt = now,
            UpdatedAt = now,
            IsDeleted = false
        };

        _context.Users.Add(user);

        if (role == "Manager")
        {
            var managerCount = await _context.ManagerDetails.CountAsync();
            var seq = 10001 + managerCount;
            var managerId = $"MGR-{seq}";
            while (await _context.ManagerDetails.AnyAsync(m => m.ManagerId == managerId))
            {
                seq++;
                managerId = $"MGR-{seq}";
            }

            var managerDetail = new ManagerDetail
            {
                ManagerDetailId = Guid.NewGuid(),
                UserId = userId,
                ManagerId = managerId,
                Department = string.IsNullOrWhiteSpace(request.DepartmentOrDesignation)
                    ? "Store Operations"
                    : request.DepartmentOrDesignation.Trim(),
                Address = request.Address?.Trim() ?? string.Empty,
                PermissionLevel = "FullProductManagement",
                RegistrationDate = now,
                ApprovalStatus = "Pending",
                CreatedAt = now,
                IsActive = true
            };

            _context.ManagerDetails.Add(managerDetail);
            await _context.SaveChangesAsync();

            return new StaffRegistrationResponseDto
            {
                Success = true,
                Message = "Manager registration submitted successfully. Your account is pending Admin approval.",
                ManagerId = managerId,
                StaffId = managerId,
                Role = "Manager",
                RegistrationDate = now
            };
        }
        else
        {
            var staffCount = await _context.StaffDetails.CountAsync();
            var seq = 1001 + staffCount;
            var staffId = $"ST-{seq.ToString().PadLeft(5, '0')}";
            while (await _context.StaffDetails.AnyAsync(s => s.StaffId == staffId))
            {
                seq++;
                staffId = $"ST-{seq.ToString().PadLeft(5, '0')}";
            }

            var staffDetail = new StaffDetail
            {
                StaffDetailId = Guid.NewGuid(),
                UserId = userId,
                StaffId = staffId,
                Designation = string.IsNullOrWhiteSpace(request.DepartmentOrDesignation)
                    ? "Billing Staff"
                    : request.DepartmentOrDesignation.Trim(),
                Address = request.Address?.Trim() ?? string.Empty,
                RegistrationDate = now,
                ApprovalStatus = "Pending",
                IsActive = true
            };

            _context.StaffDetails.Add(staffDetail);
            await _context.SaveChangesAsync();

            return new StaffRegistrationResponseDto
            {
                Success = true,
                Message = "Billing Staff registration submitted successfully. Your account is pending Admin approval.",
                StaffId = staffId,
                Role = "Staff",
                RegistrationDate = now
            };
        }
    }

    public async Task<UserDto?> GetUserByIdAsync(Guid userId)
    {
        var user = await _context.Users
            .Include(u => u.StaffDetails)
            .Include(u => u.ManagerDetails)
            .FirstOrDefaultAsync(u => u.UserId == userId && !u.IsDeleted);

        return user != null ? MapToUserDto(user) : null;
    }

    public async Task<UserDto?> GetUserByEmailAsync(string email)
    {
        var user = await _context.Users
            .Include(u => u.StaffDetails)
            .Include(u => u.ManagerDetails)
            .FirstOrDefaultAsync(u => u.Email == email && !u.IsDeleted);

        return user != null ? MapToUserDto(user) : null;
    }

    private static UserDto MapToUserDto(User user)
    {
        var dto = new UserDto
        {
            UserId = user.UserId,
            FullName = user.FullName,
            Email = user.Email,
            MobileNumber = user.MobileNumber,
            Username = user.Username,
            Role = user.Role,
            AccountStatus = user.AccountStatus
        };

        if (user.StaffDetails?.Any() == true)
        {
            var staffDetail = user.StaffDetails.First();
            dto.StaffDetail = new StaffDetailDto
            {
                StaffDetailId = staffDetail.StaffDetailId,
                StaffId = staffDetail.StaffId,
                Designation = staffDetail.Designation,
                Address = staffDetail.Address,
                ProfilePhoto = staffDetail.ProfilePhoto,
                RegistrationDate = staffDetail.RegistrationDate,
                ApprovalStatus = staffDetail.ApprovalStatus,
                IsActive = staffDetail.IsActive
            };
        }

        if (user.ManagerDetails?.Any() == true)
        {
            var managerDetail = user.ManagerDetails.First();
            dto.ManagerDetail = new ManagerDetailDto
            {
                ManagerDetailId = managerDetail.ManagerDetailId,
                ManagerId = managerDetail.ManagerId,
                Department = managerDetail.Department,
                Address = managerDetail.Address,
                RegistrationDate = managerDetail.RegistrationDate,
                ApprovalStatus = managerDetail.ApprovalStatus,
                IsActive = managerDetail.IsActive
            };
        }

        return dto;
    }
}
