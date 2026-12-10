using InventoryPro.Application.DTOs;
using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class CategoryService : ICategoryService
{
    private readonly InventoryProDbContext _context;

    public CategoryService(InventoryProDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<CategoryDto>> GetAllCategoriesAsync()
    {
        var list = await _context.Categories
            .AsNoTracking()
            .Where(c => c.IsActive)
            .Select(c => new CategoryDto
            {
                CategoryId = c.CategoryId,
                CategoryName = c.CategoryName,
                Description = c.Description,
                ImageUrl = c.ImageUrl,
                IsActive = c.IsActive,
                CreatedAt = c.CreatedAt
            })
            .ToListAsync();
        return list.OrderBy(c => c.CategoryName);
    }

    public async Task<CategoryDto?> GetCategoryByIdAsync(Guid categoryId)
    {
        return await _context.Categories
            .AsNoTracking()
            .Where(c => c.CategoryId == categoryId)
            .Select(c => new CategoryDto
            {
                CategoryId = c.CategoryId,
                CategoryName = c.CategoryName,
                Description = c.Description,
                ImageUrl = c.ImageUrl,
                IsActive = c.IsActive,
                CreatedAt = c.CreatedAt
            })
            .FirstOrDefaultAsync();
    }

    public async Task<CategoryDto> CreateCategoryAsync(CreateCategoryDto dto, Guid createdBy)
    {
        var name = (dto.CategoryName ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new InvalidOperationException("Category name is required.");

        var duplicate = await _context.Categories
            .AnyAsync(c => c.IsActive && c.CategoryName.ToLower() == name.ToLower());
        if (duplicate)
            throw new InvalidOperationException($"Category '{name}' already exists.");

        // If an inactive category with the same name exists, reactivate it instead of duplicating
        var inactiveMatch = await _context.Categories
            .FirstOrDefaultAsync(c => !c.IsActive && c.CategoryName.ToLower() == name.ToLower());

        var now = DateTime.UtcNow;
        if (inactiveMatch != null)
        {
            inactiveMatch.CategoryName = name;
            inactiveMatch.Description = dto.Description?.Trim();
            inactiveMatch.ImageUrl = dto.ImageUrl;
            inactiveMatch.IsActive = true;
            inactiveMatch.UpdatedAt = now;
            inactiveMatch.UpdatedBy = createdBy;
            await _context.SaveChangesAsync();
            return MapToCategoryDto(inactiveMatch);
        }

        var category = new Category
        {
            CategoryId = Guid.NewGuid(),
            CategoryName = name,
            Description = dto.Description?.Trim(),
            ImageUrl = dto.ImageUrl,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
            CreatedBy = createdBy
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        return MapToCategoryDto(category);
    }

    public async Task<CategoryDto> UpdateCategoryAsync(UpdateCategoryDto dto, Guid updatedBy)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(c => c.CategoryId == dto.CategoryId);

        if (category == null)
            throw new KeyNotFoundException("Category not found");

        var name = (dto.CategoryName ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new InvalidOperationException("Category name is required.");

        var duplicate = await _context.Categories
            .AnyAsync(c => c.CategoryId != dto.CategoryId && c.IsActive && c.CategoryName.ToLower() == name.ToLower());
        if (duplicate)
            throw new InvalidOperationException($"Category '{name}' already exists.");

        category.CategoryName = name;
        category.Description = dto.Description?.Trim();
        if (dto.ImageUrl != null)
            category.ImageUrl = dto.ImageUrl;
        category.IsActive = dto.IsActive;
        category.UpdatedAt = DateTime.UtcNow;
        category.UpdatedBy = updatedBy;

        await _context.SaveChangesAsync();

        return MapToCategoryDto(category);
    }

    public async Task<bool> DeleteCategoryAsync(Guid categoryId)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(c => c.CategoryId == categoryId);

        if (category == null)
            return false;

        // Check if ANY product (active or soft-deleted) references this category via FK_Products_Categories_CategoryId
        var hasAnyProducts = await _context.Products
            .AnyAsync(p => p.CategoryId == categoryId);

        if (hasAnyProducts)
        {
            // Safely deactivate category so linked products & historical billing records remain intact
            category.IsActive = false;
            category.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        _context.Categories.Remove(category);
        await _context.SaveChangesAsync();
        return true;
    }

    private static CategoryDto MapToCategoryDto(Category category)
    {
        return new CategoryDto
        {
            CategoryId = category.CategoryId,
            CategoryName = category.CategoryName,
            Description = category.Description,
            ImageUrl = category.ImageUrl,
            IsActive = category.IsActive,
            CreatedAt = category.CreatedAt
        };
    }
}
