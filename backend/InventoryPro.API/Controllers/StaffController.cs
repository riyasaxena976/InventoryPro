using InventoryPro.Application.DTOs;
using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class StaffController : ControllerBase
{
    private readonly IStaffService _staffService;

    public StaffController(IStaffService staffService)
    {
        _staffService = staffService;
    }

    [HttpGet("all")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAllRegistrations([FromQuery] string? status = null, [FromQuery] string? role = null)
    {
        var users = await _staffService.GetAllRegistrationsAsync(status, role);
        return Ok(users);
    }

    [HttpGet("pending-approvals")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetPendingApprovalsAsync()
    {
        var staff = await _staffService.GetPendingStaffApprovalsAsync();
        return Ok(staff);
    }

    [HttpGet("approved")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetApprovedStaff()
    {
        var staff = await _staffService.GetApprovedStaffAsync();
        return Ok(staff);
    }

    [HttpGet("rejected")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetRejectedStaff()
    {
        var staff = await _staffService.GetRejectedStaffAsync();
        return Ok(staff);
    }

    [HttpGet("{staffDetailId}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetStaffDetail(Guid staffDetailId)
    {
        var staff = await _staffService.GetStaffDetailAsync(staffDetailId);
        if (staff == null)
            return NotFound();

        return Ok(staff);
    }

    [HttpPost("{staffDetailId}/approve")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ApproveStaff(Guid staffDetailId)
    {
        var adminId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
        var result = await _staffService.ApproveStaffAsync(staffDetailId, adminId);

        if (!result)
            return NotFound();

        return Ok(new { message = "Staff approved successfully" });
    }

    [HttpPost("{staffDetailId}/reject")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> RejectStaff(Guid staffDetailId, [FromBody] RejectStaffDto dto)
    {
        var result = await _staffService.RejectStaffAsync(staffDetailId, dto.RejectionReason);

        if (!result)
            return NotFound();

        return Ok(new { message = "Staff registration rejected" });
    }

    [HttpPost("{staffDetailId}/deactivate")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeactivateStaff(Guid staffDetailId)
    {
        var result = await _staffService.DeactivateStaffAsync(staffDetailId);

        if (!result)
            return NotFound();

        return Ok(new { message = "Staff deactivated successfully" });
    }

    [HttpPost("{staffDetailId}/reactivate")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ReactivateStaff(Guid staffDetailId)
    {
        var result = await _staffService.ReactivateStaffAsync(staffDetailId);

        if (!result)
            return NotFound();

        return Ok(new { message = "Staff reactivated successfully" });
    }
}

public class RejectStaffDto
{
    public string RejectionReason { get; set; } = string.Empty;
}
