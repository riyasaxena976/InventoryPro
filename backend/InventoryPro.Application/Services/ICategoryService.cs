using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface ICategoryService
{
    Task<IEnumerable<CategoryDto>> GetAllCategoriesAsync();
    Task<CategoryDto?> GetCategoryByIdAsync(Guid categoryId);
    Task<CategoryDto> CreateCategoryAsync(CreateCategoryDto dto, Guid createdBy);
    Task<CategoryDto> UpdateCategoryAsync(UpdateCategoryDto dto, Guid updatedBy);
    Task<bool> DeleteCategoryAsync(Guid categoryId);
}
