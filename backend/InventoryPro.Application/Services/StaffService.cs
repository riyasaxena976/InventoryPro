using InventoryPro.Application.DTOs;
using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class StaffService : IStaffService
{
    private readonly InventoryProDbContext _context;

    public StaffService(InventoryProDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<StaffApprovalListItemDto>> GetPendingStaffApprovalsAsync()
    {
        return await GetAllRegistrationsAsync("Pending", null);
    }

    public async Task<IEnumerable<StaffApprovalListItemDto>> GetApprovedStaffAsync()
    {
        return await GetAllRegistrationsAsync("Approved", null);
    }

    public async Task<IEnumerable<StaffApprovalListItemDto>> GetRejectedStaffAsync()
    {
        return await GetAllRegistrationsAsync("Rejected", null);
    }

    public async Task<IEnumerable<StaffApprovalListItemDto>> GetAllRegistrationsAsync(string? status = null, string? role = null)
    {
        var results = new List<StaffApprovalListItemDto>();

        if (string.IsNullOrWhiteSpace(role) || role.Equals("Manager", StringComparison.OrdinalIgnoreCase))
        {
            var managerQuery = _context.ManagerDetails
                .Include(md => md.User)
                .Where(md => md.User != null && !md.User.IsDeleted);

            if (!string.IsNullOrWhiteSpace(status))
                managerQuery = managerQuery.Where(md => md.ApprovalStatus == status);

            var managers = await managerQuery.ToListAsync();
            results.AddRange(managers.Select(MapManagerToDto));
        }

        if (string.IsNullOrWhiteSpace(role) || role.Equals("Staff", StringComparison.OrdinalIgnoreCase))
        {
            var staffQuery = _context.StaffDetails
                .Include(sd => sd.User)
                .Where(sd => sd.User != null && !sd.User.IsDeleted);

            if (!string.IsNullOrWhiteSpace(status))
                staffQuery = staffQuery.Where(sd => sd.ApprovalStatus == status);

            var staffList = await staffQuery.ToListAsync();
            results.AddRange(staffList.Select(MapStaffToDto));
        }

        return results.OrderByDescending(r => r.RegistrationDate);
    }

    public async Task<StaffApprovalListItemDto?> GetStaffDetailAsync(Guid detailId)
    {
        var staffDetail = await _context.StaffDetails
            .Include(sd => sd.User)
            .FirstOrDefaultAsync(sd => sd.StaffDetailId == detailId);

        if (staffDetail != null)
            return MapStaffToDto(staffDetail);

        var managerDetail = await _context.ManagerDetails
            .Include(md => md.User)
            .FirstOrDefaultAsync(md => md.ManagerDetailId == detailId);

        return managerDetail != null ? MapManagerToDto(managerDetail) : null;
    }

    public async Task<bool> ApproveStaffAsync(Guid detailId, Guid approvingAdminId)
    {
        var now = DateTime.UtcNow;

        var staffDetail = await _context.StaffDetails
            .Include(sd => sd.User)
            .FirstOrDefaultAsync(sd => sd.StaffDetailId == detailId);

        if (staffDetail != null)
        {
            staffDetail.ApprovalStatus = "Approved";
            staffDetail.ApprovedBy = approvingAdminId;
            staffDetail.ApprovedAt = now;
            staffDetail.IsActive = true;
            staffDetail.RejectionReason = null;

            if (staffDetail.User != null)
            {
                staffDetail.User.AccountStatus = "Active";
                staffDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        var managerDetail = await _context.ManagerDetails
            .Include(md => md.User)
            .FirstOrDefaultAsync(md => md.ManagerDetailId == detailId);

        if (managerDetail != null)
        {
            managerDetail.ApprovalStatus = "Approved";
            managerDetail.ApprovedBy = approvingAdminId;
            managerDetail.ApprovedAt = now;
            managerDetail.IsActive = true;
            managerDetail.RejectionReason = null;

            if (managerDetail.User != null)
            {
                managerDetail.User.AccountStatus = "Active";
                managerDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        return false;
    }

    public async Task<bool> RejectStaffAsync(Guid detailId, string rejectionReason)
    {
        var now = DateTime.UtcNow;

        var staffDetail = await _context.StaffDetails
            .Include(sd => sd.User)
            .FirstOrDefaultAsync(sd => sd.StaffDetailId == detailId);

        if (staffDetail != null)
        {
            staffDetail.ApprovalStatus = "Rejected";
            staffDetail.RejectionReason = rejectionReason;
            staffDetail.RejectedAt = now;

            if (staffDetail.User != null)
            {
                staffDetail.User.AccountStatus = "Rejected";
                staffDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        var managerDetail = await _context.ManagerDetails
            .Include(md => md.User)
            .FirstOrDefaultAsync(md => md.ManagerDetailId == detailId);

        if (managerDetail != null)
        {
            managerDetail.ApprovalStatus = "Rejected";
            managerDetail.RejectionReason = rejectionReason;
            managerDetail.RejectedAt = now;

            if (managerDetail.User != null)
            {
                managerDetail.User.AccountStatus = "Rejected";
                managerDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        return false;
    }

    public async Task<bool> DeactivateStaffAsync(Guid detailId)
    {
        var now = DateTime.UtcNow;

        var staffDetail = await _context.StaffDetails
            .Include(sd => sd.User)
            .FirstOrDefaultAsync(sd => sd.StaffDetailId == detailId);

        if (staffDetail != null)
        {
            staffDetail.IsActive = false;
            staffDetail.DeactivatedAt = now;

            if (staffDetail.User != null)
            {
                staffDetail.User.AccountStatus = "Inactive";
                staffDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        var managerDetail = await _context.ManagerDetails
            .Include(md => md.User)
            .FirstOrDefaultAsync(md => md.ManagerDetailId == detailId);

        if (managerDetail != null)
        {
            managerDetail.IsActive = false;
            managerDetail.DeactivatedAt = now;

            if (managerDetail.User != null)
            {
                managerDetail.User.AccountStatus = "Inactive";
                managerDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        return false;
    }

    public async Task<bool> ReactivateStaffAsync(Guid detailId)
    {
        var now = DateTime.UtcNow;

        var staffDetail = await _context.StaffDetails
            .Include(sd => sd.User)
            .FirstOrDefaultAsync(sd => sd.StaffDetailId == detailId);

        if (staffDetail != null)
        {
            staffDetail.IsActive = true;
            staffDetail.DeactivatedAt = null;
            staffDetail.ApprovalStatus = "Approved";

            if (staffDetail.User != null)
            {
                staffDetail.User.AccountStatus = "Active";
                staffDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        var managerDetail = await _context.ManagerDetails
            .Include(md => md.User)
            .FirstOrDefaultAsync(md => md.ManagerDetailId == detailId);

        if (managerDetail != null)
        {
            managerDetail.IsActive = true;
            managerDetail.DeactivatedAt = null;
            managerDetail.ApprovalStatus = "Approved";

            if (managerDetail.User != null)
            {
                managerDetail.User.AccountStatus = "Active";
                managerDetail.User.UpdatedAt = now;
            }

            await _context.SaveChangesAsync();
            return true;
        }

        return false;
    }

    private static StaffApprovalListItemDto MapStaffToDto(StaffDetail staffDetail)
    {
        return new StaffApprovalListItemDto
        {
            StaffDetailId = staffDetail.StaffDetailId,
            UserId = staffDetail.UserId,
            StaffId = staffDetail.StaffId,
            Role = "Staff",
            FullName = staffDetail.User?.FullName ?? string.Empty,
            Email = staffDetail.User?.Email ?? string.Empty,
            MobileNumber = staffDetail.User?.MobileNumber ?? string.Empty,
            Designation = staffDetail.Designation,
            Address = staffDetail.Address,
            RegistrationDate = staffDetail.RegistrationDate,
            ApprovalStatus = staffDetail.ApprovalStatus,
            AccountStatus = staffDetail.User?.AccountStatus ?? staffDetail.ApprovalStatus,
            RejectionReason = staffDetail.RejectionReason,
            IsActive = staffDetail.IsActive
        };
    }

    private static StaffApprovalListItemDto MapManagerToDto(ManagerDetail managerDetail)
    {
        return new StaffApprovalListItemDto
        {
            StaffDetailId = managerDetail.ManagerDetailId,
            UserId = managerDetail.UserId,
            StaffId = managerDetail.ManagerId,
            Role = "Manager",
            FullName = managerDetail.User?.FullName ?? string.Empty,
            Email = managerDetail.User?.Email ?? string.Empty,
            MobileNumber = managerDetail.User?.MobileNumber ?? string.Empty,
            Designation = managerDetail.Department,
            Address = managerDetail.Address,
            RegistrationDate = managerDetail.RegistrationDate == default ? managerDetail.CreatedAt : managerDetail.RegistrationDate,
            ApprovalStatus = managerDetail.ApprovalStatus,
            AccountStatus = managerDetail.User?.AccountStatus ?? managerDetail.ApprovalStatus,
            RejectionReason = managerDetail.RejectionReason,
            IsActive = managerDetail.IsActive
        };
    }
}
