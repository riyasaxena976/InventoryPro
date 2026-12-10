using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface IStaffService
{
    Task<IEnumerable<StaffApprovalListItemDto>> GetPendingStaffApprovalsAsync();
    Task<IEnumerable<StaffApprovalListItemDto>> GetApprovedStaffAsync();
    Task<IEnumerable<StaffApprovalListItemDto>> GetRejectedStaffAsync();
    Task<IEnumerable<StaffApprovalListItemDto>> GetAllRegistrationsAsync(string? status = null, string? role = null);
    Task<StaffApprovalListItemDto?> GetStaffDetailAsync(Guid detailId);
    Task<bool> ApproveStaffAsync(Guid detailId, Guid approvingAdminId);
    Task<bool> RejectStaffAsync(Guid detailId, string rejectionReason);
    Task<bool> DeactivateStaffAsync(Guid detailId);
    Task<bool> ReactivateStaffAsync(Guid detailId);
}
