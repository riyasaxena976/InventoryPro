using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface IAuthService
{
    Task<LoginResponseDto> LoginAsync(LoginRequestDto request);
    Task<StaffRegistrationResponseDto> RegisterStaffAsync(StaffRegistrationDto request);
    Task<StaffRegistrationResponseDto> RegisterUserAsync(UserRegistrationDto request);
    Task<UserDto?> GetUserByIdAsync(Guid userId);
    Task<UserDto?> GetUserByEmailAsync(string email);
}
