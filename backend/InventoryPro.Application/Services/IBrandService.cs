using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface IBrandService
{
    Task<IEnumerable<BrandDto>> GetAllBrandsAsync();
    Task<BrandDto?> GetBrandByIdAsync(Guid brandId);
    Task<BrandDto> CreateBrandAsync(CreateBrandDto dto, Guid createdBy);
    Task<BrandDto> UpdateBrandAsync(UpdateBrandDto dto, Guid updatedBy);
    Task<bool> DeleteBrandAsync(Guid brandId);
}
