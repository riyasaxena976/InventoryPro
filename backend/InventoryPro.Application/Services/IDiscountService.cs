using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface IDiscountService
{
    Task<IEnumerable<DiscountDto>> GetAllDiscountsAsync();
    Task<IEnumerable<DiscountDto>> GetActiveDiscountsAsync();
    Task<DiscountDto?> GetDiscountByIdAsync(Guid discountId);
    Task<DiscountDto> CreateDiscountAsync(CreateDiscountDto dto, Guid createdBy);
    Task<DiscountDto> UpdateDiscountAsync(UpdateDiscountDto dto, Guid updatedBy);
    Task<bool> ToggleDiscountStatusAsync(Guid discountId, Guid updatedBy);
    Task<bool> DeleteDiscountAsync(Guid discountId);
}
