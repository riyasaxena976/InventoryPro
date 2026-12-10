using InventoryPro.Application.DTOs;
using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class DiscountService : IDiscountService
{
    private readonly InventoryProDbContext _context;

    public DiscountService(InventoryProDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<DiscountDto>> GetAllDiscountsAsync()
    {
        var discounts = await _context.Discounts
            .Include(d => d.DiscountProducts)
            .Include(d => d.DiscountCategories)
            .OrderByDescending(d => d.CreatedAt)
            .ToListAsync();

        return await MapListAsync(discounts);
    }

    public async Task<IEnumerable<DiscountDto>> GetActiveDiscountsAsync()
    {
        var now = DateTime.UtcNow;
        var discounts = await _context.Discounts
            .Include(d => d.DiscountProducts)
            .Include(d => d.DiscountCategories)
            .Where(d => d.IsActive && d.StartDate <= now && d.EndDate >= now &&
                        (d.UsageLimit == null || d.UsedCount < d.UsageLimit))
            .OrderByDescending(d => d.DiscountValue)
            .ToListAsync();

        return await MapListAsync(discounts);
    }

    public async Task<DiscountDto?> GetDiscountByIdAsync(Guid discountId)
    {
        var discount = await _context.Discounts
            .Include(d => d.DiscountProducts)
            .Include(d => d.DiscountCategories)
            .FirstOrDefaultAsync(d => d.DiscountId == discountId);

        if (discount == null) return null;
        return (await MapListAsync(new[] { discount })).First();
    }

    public async Task<DiscountDto> CreateDiscountAsync(CreateDiscountDto dto, Guid createdBy)
    {
        ValidateDiscount(dto);
        var now = DateTime.UtcNow;
        var discountId = Guid.NewGuid();

        var status = ComputeStatus(dto.IsActive, dto.StartDate, dto.EndDate, now);

        var discount = new Discount
        {
            DiscountId = discountId,
            OfferName = dto.OfferName.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            DiscountType = dto.DiscountType,
            DiscountValue = dto.DiscountValue,
            DiscountScope = dto.DiscountScope,
            MinimumBillAmount = dto.MinimumBillAmount,
            MaximumDiscount = dto.MaximumDiscount,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            UsageLimit = dto.UsageLimit,
            UsedCount = 0,
            Status = status,
            IsActive = dto.IsActive,
            CreatedBy = createdBy,
            CreatedAt = now,
            UpdatedAt = now
        };

        _context.Discounts.Add(discount);

        if (dto.DiscountScope == "SelectedProducts" && dto.ProductIds.Any())
        {
            foreach (var pid in dto.ProductIds.Distinct())
            {
                _context.DiscountProducts.Add(new DiscountProduct
                {
                    DiscountProductId = Guid.NewGuid(),
                    DiscountId = discountId,
                    ProductId = pid
                });
            }
        }

        if (dto.DiscountScope == "SelectedCategories" && dto.CategoryIds.Any())
        {
            foreach (var cid in dto.CategoryIds.Distinct())
            {
                _context.DiscountCategories.Add(new DiscountCategory
                {
                    DiscountCategoryId = Guid.NewGuid(),
                    DiscountId = discountId,
                    CategoryId = cid
                });
            }
        }

        await _context.SaveChangesAsync();
        return (await GetDiscountByIdAsync(discountId))!;
    }

    public async Task<DiscountDto> UpdateDiscountAsync(UpdateDiscountDto dto, Guid updatedBy)
    {
        ValidateDiscount(dto);

        var discount = await _context.Discounts
            .Include(d => d.DiscountProducts)
            .Include(d => d.DiscountCategories)
            .FirstOrDefaultAsync(d => d.DiscountId == dto.DiscountId);

        if (discount == null)
            throw new KeyNotFoundException("Discount not found.");

        var now = DateTime.UtcNow;
        discount.OfferName = dto.OfferName.Trim();
        discount.Description = dto.Description?.Trim() ?? string.Empty;
        discount.DiscountType = dto.DiscountType;
        discount.DiscountValue = dto.DiscountValue;
        discount.DiscountScope = dto.DiscountScope;
        discount.MinimumBillAmount = dto.MinimumBillAmount;
        discount.MaximumDiscount = dto.MaximumDiscount;
        discount.StartDate = dto.StartDate;
        discount.EndDate = dto.EndDate;
        discount.UsageLimit = dto.UsageLimit;
        discount.IsActive = dto.IsActive;
        discount.Status = ComputeStatus(dto.IsActive, dto.StartDate, dto.EndDate, now);
        discount.UpdatedAt = now;

        if (discount.DiscountProducts?.Any() == true)
            _context.DiscountProducts.RemoveRange(discount.DiscountProducts);

        if (discount.DiscountCategories?.Any() == true)
            _context.DiscountCategories.RemoveRange(discount.DiscountCategories);

        if (dto.DiscountScope == "SelectedProducts" && dto.ProductIds.Any())
        {
            foreach (var pid in dto.ProductIds.Distinct())
            {
                _context.DiscountProducts.Add(new DiscountProduct
                {
                    DiscountProductId = Guid.NewGuid(),
                    DiscountId = discount.DiscountId,
                    ProductId = pid
                });
            }
        }

        if (dto.DiscountScope == "SelectedCategories" && dto.CategoryIds.Any())
        {
            foreach (var cid in dto.CategoryIds.Distinct())
            {
                _context.DiscountCategories.Add(new DiscountCategory
                {
                    DiscountCategoryId = Guid.NewGuid(),
                    DiscountId = discount.DiscountId,
                    CategoryId = cid
                });
            }
        }

        await _context.SaveChangesAsync();
        return (await GetDiscountByIdAsync(discount.DiscountId))!;
    }

    public async Task<bool> ToggleDiscountStatusAsync(Guid discountId, Guid updatedBy)
    {
        var discount = await _context.Discounts.FirstOrDefaultAsync(d => d.DiscountId == discountId);
        if (discount == null) return false;

        discount.IsActive = !discount.IsActive;
        discount.Status = ComputeStatus(discount.IsActive, discount.StartDate, discount.EndDate, DateTime.UtcNow);
        discount.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteDiscountAsync(Guid discountId)
    {
        var discount = await _context.Discounts.FirstOrDefaultAsync(d => d.DiscountId == discountId);
        if (discount == null) return false;

        _context.Discounts.Remove(discount);
        await _context.SaveChangesAsync();
        return true;
    }

    private static void ValidateDiscount(CreateDiscountDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.OfferName))
            throw new InvalidOperationException("Offer name is required.");

        if (dto.DiscountValue <= 0)
            throw new InvalidOperationException("Discount value must be greater than zero.");

        if (dto.DiscountType == "Percentage" && dto.DiscountValue > 100)
            throw new InvalidOperationException("Percentage discount cannot exceed 100%.");

        if (dto.EndDate < dto.StartDate)
            throw new InvalidOperationException("End date must be on or after start date.");
    }

    private static string ComputeStatus(bool isActive, DateTime start, DateTime end, DateTime now)
    {
        if (!isActive) return "Inactive";
        if (now < start) return "Scheduled";
        if (now > end) return "Expired";
        return "Active";
    }

    private async Task<List<DiscountDto>> MapListAsync(IEnumerable<Discount> discounts)
    {
        var list = discounts.ToList();
        var productLookup = await _context.Products
            .Where(p => !p.IsDeleted)
            .ToDictionaryAsync(p => p.ProductId, p => p.ProductName);
        var categoryLookup = await _context.Categories
            .ToDictionaryAsync(c => c.CategoryId, c => c.CategoryName);

        var now = DateTime.UtcNow;
        return list.Select(d =>
        {
            var prodIds = d.DiscountProducts?.Select(dp => dp.ProductId).ToList() ?? new List<Guid>();
            var catIds = d.DiscountCategories?.Select(dc => dc.CategoryId).ToList() ?? new List<Guid>();

            return new DiscountDto
            {
                DiscountId = d.DiscountId,
                OfferName = d.OfferName,
                Description = d.Description,
                DiscountType = d.DiscountType,
                DiscountValue = d.DiscountValue,
                DiscountScope = d.DiscountScope,
                MinimumBillAmount = d.MinimumBillAmount,
                MaximumDiscount = d.MaximumDiscount,
                StartDate = d.StartDate,
                EndDate = d.EndDate,
                UsageLimit = d.UsageLimit,
                UsedCount = d.UsedCount,
                Status = ComputeStatus(d.IsActive, d.StartDate, d.EndDate, now),
                IsActive = d.IsActive,
                ProductIds = prodIds,
                ProductNames = prodIds.Where(id => productLookup.ContainsKey(id)).Select(id => productLookup[id]).ToList(),
                CategoryIds = catIds,
                CategoryNames = catIds.Where(id => categoryLookup.ContainsKey(id)).Select(id => categoryLookup[id]).ToList(),
                CreatedAt = d.CreatedAt
            };
        }).ToList();
    }
}
