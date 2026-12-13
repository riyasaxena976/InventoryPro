using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface IProductService
{
    Task<IEnumerable<ProductDto>> GetAllProductsAsync(
        bool includeInactive = false,
        string? search = null,
        Guid? categoryId = null,
        string? brand = null,
        string? stockStatus = null);
    Task<IEnumerable<StaffProductDto>> GetStaffProductsAsync(string? search = null, Guid? categoryId = null);
    Task<ProductDto?> GetProductByIdAsync(Guid productId);
    Task<ProductDto?> GetProductBySKUAsync(string sku);
    Task<IEnumerable<ProductDto>> GetProductsByCategoryAsync(Guid categoryId);
    Task<IEnumerable<ProductDto>> GetLowStockProductsAsync();
    Task<IEnumerable<ProductDto>> GetOutOfStockProductsAsync();
    Task<ProductDto> CreateProductAsync(CreateProductDto dto, Guid createdBy);
    Task<ProductDto> UpdateProductAsync(UpdateProductDto dto, Guid updatedBy);
    Task<bool> DeleteProductAsync(Guid productId);
    Task<bool> UpdateStockAsync(Guid productId, int quantityChange, string reason, Guid updatedBy = default, string? transactionType = null, string? referenceNumber = null);
    Task<IEnumerable<StockMovementDto>> GetStockMovementsAsync(
        Guid? productId = null,
        int count = 200,
        DateTime? fromDate = null,
        DateTime? toDate = null,
        string? transactionType = null);
}
