using InventoryPro.Application.DTOs;
using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class BrandService : IBrandService
{
    private readonly InventoryProDbContext _context;

    public BrandService(InventoryProDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<BrandDto>> GetAllBrandsAsync()
    {
        var brands = await _context.Brands
            .OrderBy(b => b.BrandName)
            .ToListAsync();

        var productCounts = await _context.Products
            .Where(p => !p.IsDeleted)
            .GroupBy(p => p.Brand.ToLower())
            .Select(g => new { BrandKey = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.BrandKey, x => x.Count);

        return brands.Select(b => new BrandDto
        {
            BrandId = b.BrandId,
            BrandName = b.BrandName,
            Description = b.Description,
            IsActive = b.IsActive,
            ProductCount = productCounts.GetValueOrDefault(b.BrandName.ToLower(), 0),
            CreatedAt = b.CreatedAt
        });
    }

    public async Task<BrandDto?> GetBrandByIdAsync(Guid brandId)
    {
        var brand = await _context.Brands.FirstOrDefaultAsync(b => b.BrandId == brandId);
        if (brand == null) return null;

        var count = await _context.Products.CountAsync(p => !p.IsDeleted && p.Brand.ToLower() == brand.BrandName.ToLower());
        return new BrandDto
        {
            BrandId = brand.BrandId,
            BrandName = brand.BrandName,
            Description = brand.Description,
            IsActive = brand.IsActive,
            ProductCount = count,
            CreatedAt = brand.CreatedAt
        };
    }

    public async Task<BrandDto> CreateBrandAsync(CreateBrandDto dto, Guid createdBy)
    {
        var name = dto.BrandName.Trim();
        if (string.IsNullOrWhiteSpace(name))
            throw new InvalidOperationException("Brand name is required.");

        var exists = await _context.Brands.AnyAsync(b => b.BrandName.ToLower() == name.ToLower());
        if (exists)
            throw new InvalidOperationException($"Brand '{name}' already exists.");

        var now = DateTime.UtcNow;
        var brand = new Brand
        {
            BrandId = Guid.NewGuid(),
            BrandName = name,
            Description = dto.Description?.Trim(),
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
            CreatedBy = createdBy
        };

        _context.Brands.Add(brand);
        await _context.SaveChangesAsync();

        return new BrandDto
        {
            BrandId = brand.BrandId,
            BrandName = brand.BrandName,
            Description = brand.Description,
            IsActive = brand.IsActive,
            ProductCount = 0,
            CreatedAt = brand.CreatedAt
        };
    }

    public async Task<BrandDto> UpdateBrandAsync(UpdateBrandDto dto, Guid updatedBy)
    {
        var brand = await _context.Brands.FirstOrDefaultAsync(b => b.BrandId == dto.BrandId);
        if (brand == null)
            throw new KeyNotFoundException("Brand not found.");

        var name = dto.BrandName.Trim();
        var duplicate = await _context.Brands.AnyAsync(b => b.BrandId != dto.BrandId && b.BrandName.ToLower() == name.ToLower());
        if (duplicate)
            throw new InvalidOperationException($"Brand '{name}' already exists.");

        var oldName = brand.BrandName;
        brand.BrandName = name;
        brand.Description = dto.Description?.Trim();
        brand.IsActive = dto.IsActive;
        brand.UpdatedAt = DateTime.UtcNow;
        brand.UpdatedBy = updatedBy;

        // Keep product brand names synchronized
        if (!string.Equals(oldName, name, StringComparison.Ordinal))
        {
            var products = await _context.Products
                .Where(p => p.BrandId == brand.BrandId || p.Brand == oldName)
                .ToListAsync();

            foreach (var p in products)
            {
                p.Brand = name;
                p.BrandId = brand.BrandId;
            }
        }

        await _context.SaveChangesAsync();

        var count = await _context.Products.CountAsync(p => !p.IsDeleted && p.BrandId == brand.BrandId);
        return new BrandDto
        {
            BrandId = brand.BrandId,
            BrandName = brand.BrandName,
            Description = brand.Description,
            IsActive = brand.IsActive,
            ProductCount = count,
            CreatedAt = brand.CreatedAt
        };
    }

    public async Task<bool> DeleteBrandAsync(Guid brandId)
    {
        var brand = await _context.Brands.FirstOrDefaultAsync(b => b.BrandId == brandId);
        if (brand == null) return false;

        var inUse = await _context.Products.AnyAsync(p => !p.IsDeleted && (p.BrandId == brandId || p.Brand.ToLower() == brand.BrandName.ToLower()));
        if (inUse)
            throw new InvalidOperationException("Cannot delete brand with existing products.");

        _context.Brands.Remove(brand);
        await _context.SaveChangesAsync();
        return true;
    }
}
