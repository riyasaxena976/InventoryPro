using InventoryPro.Application.DTOs;
using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequestDto request)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var result = await _authService.LoginAsync(request);
        return Ok(result);
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] UserRegistrationDto request)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var result = await _authService.RegisterUserAsync(request);
        return Ok(result);
    }

    [HttpPost("register-staff")]
    public async Task<IActionResult> RegisterStaff([FromBody] StaffRegistrationDto request)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var result = await _authService.RegisterStaffAsync(request);
        return Ok(result);
    }

    [HttpPost("register-manager")]
    public async Task<IActionResult> RegisterManager([FromBody] ManagerRegistrationDto request)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var result = await _authService.RegisterUserAsync(new UserRegistrationDto
        {
            FullName = request.FullName,
            Email = request.Email,
            MobileNumber = request.MobileNumber,
            Username = request.Username,
            Password = request.Password,
            ConfirmPassword = string.IsNullOrEmpty(request.ConfirmPassword) ? request.Password : request.ConfirmPassword,
            Role = "Manager",
            Address = request.Address,
            DepartmentOrDesignation = string.IsNullOrWhiteSpace(request.Department) ? "Store Operations" : request.Department
        });
        return Ok(result);
    }

    [HttpGet("user/{userId}")]
    public async Task<IActionResult> GetUser(Guid userId)
    {
        var user = await _authService.GetUserByIdAsync(userId);
        if (user == null)
            return NotFound();

        return Ok(user);
    }

    [HttpGet("user-by-email/{email}")]
    public async Task<IActionResult> GetUserByEmail(string email)
    {
        var user = await _authService.GetUserByEmailAsync(email);
        if (user == null)
            return NotFound();

        return Ok(user);
    }
}
