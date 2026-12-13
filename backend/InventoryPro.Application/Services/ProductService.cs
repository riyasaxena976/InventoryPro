using InventoryPro.Application.DTOs;
using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace InventoryPro.Application.Services;

public class ProductService : IProductService
{
    private readonly InventoryProDbContext _context;

    public ProductService(InventoryProDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<ProductDto>> GetAllProductsAsync(
        bool includeInactive = false,
        string? search = null,
        Guid? categoryId = null,
        string? brand = null,
        string? stockStatus = null)
    {
        var query = _context.Products
            .AsNoTracking()
            .Where(p => !p.IsDeleted);

        if (!includeInactive)
            query = query.Where(p => p.IsActive);

        if (categoryId.HasValue)
            query = query.Where(p => p.CategoryId == categoryId.Value);

        if (!string.IsNullOrWhiteSpace(brand))
        {
            var b = brand.Trim().ToLower();
            query = query.Where(p => p.Brand.ToLower() == b);
        }

        if (!string.IsNullOrWhiteSpace(stockStatus))
        {
            switch (stockStatus.Trim().ToLower())
            {
                case "low":
                    query = query.Where(p => p.CurrentStock > 0 && p.CurrentStock <= p.MinimumStockLevel);
                    break;
                case "out":
                    query = query.Where(p => p.CurrentStock == 0);
                    break;
                case "in":
                    query = query.Where(p => p.CurrentStock > 0);
                    break;
            }
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var q = search.Trim();
            query = query.Where(p =>
                p.ProductName.Contains(q) ||
                p.ProductCode.Contains(q) ||
                p.SKU.Contains(q) ||
                p.Brand.Contains(q) ||
                p.Barcode.Contains(q) ||
                (p.Category != null && p.Category.CategoryName.Contains(q)));
        }

        var items = await query
            .Select(p => new ProductDto
            {
                ProductId = p.ProductId,
                ProductCode = p.ProductCode,
                ProductName = p.ProductName,
                SKU = p.SKU,
                CategoryId = p.CategoryId,
                CategoryName = p.Category != null ? p.Category.CategoryName : null,
                BrandId = p.BrandId,
                Brand = p.Brand,
                SizeOrWeight = p.SizeOrWeight,
                Description = p.Description,
                PurchasePrice = p.PurchasePrice,
                MRP = p.MRP,
                SellingPrice = p.SellingPrice,
                ProfitMargin = p.SellingPrice - p.PurchasePrice,
                ProfitMarginPercent = p.PurchasePrice > 0
                    ? Math.Round(((p.SellingPrice - p.PurchasePrice) / p.PurchasePrice) * 100m, 2)
                    : 0m,
                CurrentStock = p.CurrentStock,
                MinimumStockLevel = p.MinimumStockLevel,
                Unit = p.Unit,
                GstRate = p.GstRate,
                Barcode = p.Barcode,
                BatchNumber = p.BatchNumber,
                ManufacturingDate = p.ManufacturingDate,
                ExpiryDate = p.ExpiryDate,
                IsActive = p.IsActive,
                CreatedAt = p.CreatedAt
            })
            .ToListAsync();

        if (items.Count > 0)
        {
            var imageMap = await GetPrimaryImageMapAsync();
            foreach (var item in items)
            {
                if (imageMap.TryGetValue(item.ProductId, out var imgUrl))
                    item.PrimaryImageUrl = imgUrl;
            }
        }

        return items
            .OrderBy(p => p.ProductCode)
            .ThenBy(p => p.ProductName)
            .ToList();
    }

    public async Task<IEnumerable<StaffProductDto>> GetStaffProductsAsync(string? search = null, Guid? categoryId = null)
    {
        var query = _context.Products
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.IsActive);

        if (categoryId.HasValue)
            query = query.Where(p => p.CategoryId == categoryId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var q = search.Trim();
            query = query.Where(p =>
                p.ProductName.Contains(q) ||
                p.ProductCode.Contains(q) ||
                p.SKU.Contains(q) ||
                p.Brand.Contains(q));
        }

        var items = await query
            .Select(p => new StaffProductDto
            {
                ProductId = p.ProductId,
                ProductCode = p.ProductCode,
                ProductName = p.ProductName,
                SKU = p.SKU,
                CategoryId = p.CategoryId,
                CategoryName = p.Category != null ? p.Category.CategoryName : null,
                Brand = p.Brand,
                SizeOrWeight = p.SizeOrWeight,
                MRP = p.MRP,
                SellingPrice = p.SellingPrice,
                CurrentStock = p.CurrentStock,
                Unit = p.Unit,
                IsActive = p.IsActive
            })
            .ToListAsync();

        if (items.Count > 0)
        {
            var imageMap = await GetPrimaryImageMapAsync();
            foreach (var item in items)
            {
                if (imageMap.TryGetValue(item.ProductId, out var imgUrl))
                    item.PrimaryImageUrl = imgUrl;
            }
        }

        return items.OrderBy(p => p.ProductName).ToList();
    }

    private async Task<Dictionary<Guid, string>> GetPrimaryImageMapAsync()
    {
        var imgs = await _context.ProductImages
            .AsNoTracking()
            .Select(pi => new { pi.ProductId, pi.ImageUrl, pi.IsPrimary })
            .ToListAsync();

        var map = new Dictionary<Guid, string>(imgs.Count);
        foreach (var img in imgs.OrderByDescending(i => i.IsPrimary))
        {
            map.TryAdd(img.ProductId, img.ImageUrl);
        }
        return map;
    }

    public async Task<ProductDto?> GetProductByIdAsync(Guid productId)
    {
        var product = await _context.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == productId && !p.IsDeleted);

        return product != null ? MapToProductDto(product) : null;
    }

    public async Task<ProductDto?> GetProductBySKUAsync(string sku)
    {
        var product = await _context.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.SKU == sku && !p.IsDeleted && p.IsActive);

        return product != null ? MapToProductDto(product) : null;
    }

    public async Task<IEnumerable<ProductDto>> GetProductsByCategoryAsync(Guid categoryId)
    {
        return await GetAllProductsAsync(categoryId: categoryId);
    }

    public async Task<IEnumerable<ProductDto>> GetLowStockProductsAsync()
    {
        return await GetAllProductsAsync(stockStatus: "low");
    }

    public async Task<IEnumerable<ProductDto>> GetOutOfStockProductsAsync()
    {
        return await GetAllProductsAsync(stockStatus: "out");
    }

    public async Task<ProductDto> CreateProductAsync(CreateProductDto dto, Guid createdBy)
    {
        if (dto.PurchasePrice < 0 || dto.MRP <= 0 || dto.SellingPrice <= 0)
            throw new InvalidOperationException("Prices must be valid positive values.");

        if (dto.SellingPrice > dto.MRP)
            throw new InvalidOperationException("Selling Price cannot exceed MRP.");

        if (dto.InitialStock < 0)
            throw new InvalidOperationException("Initial stock cannot be negative.");

        var category = await _context.Categories.FirstOrDefaultAsync(c => c.CategoryId == dto.CategoryId);
        if (category == null)
            throw new InvalidOperationException("Selected category does not exist.");

        var (brandId, brandName) = await ResolveOrCreateBrandAsync(dto.BrandId, dto.Brand, createdBy);

        var productCode = string.IsNullOrWhiteSpace(dto.ProductCode)
            ? await GenerateUniqueProductCodeAsync()
            : dto.ProductCode.Trim().ToUpperInvariant();

        if (await _context.Products.AnyAsync(p => p.ProductCode == productCode))
            throw new InvalidOperationException($"Duplicate Product ID '{productCode}' is not allowed.");

        var sku = string.IsNullOrWhiteSpace(dto.SKU)
            ? await GenerateUniqueSkuAsync(category.CategoryName, brandName)
            : dto.SKU.Trim().ToUpperInvariant();

        if (await _context.Products.AnyAsync(p => p.SKU == sku))
            throw new InvalidOperationException($"Duplicate SKU '{sku}' is not allowed.");

        var now = DateTime.UtcNow;
        var product = new Product
        {
            ProductId = Guid.NewGuid(),
            ProductCode = productCode,
            ProductName = dto.ProductName.Trim(),
            SKU = sku,
            CategoryId = dto.CategoryId,
            BrandId = brandId,
            Brand = brandName,
            SizeOrWeight = dto.SizeOrWeight?.Trim() ?? string.Empty,
            Description = dto.Description?.Trim(),
            PurchasePrice = dto.PurchasePrice,
            MRP = dto.MRP,
            SellingPrice = dto.SellingPrice,
            InitialStock = dto.InitialStock,
            CurrentStock = dto.InitialStock,
            MinimumStockLevel = dto.MinimumStockLevel,
            Unit = string.IsNullOrWhiteSpace(dto.Unit) ? "Piece" : dto.Unit.Trim(),
            GstRate = dto.GstRate,
            Barcode = string.IsNullOrWhiteSpace(dto.Barcode) ? sku : dto.Barcode.Trim(),
            BatchNumber = dto.BatchNumber,
            ManufacturingDate = dto.ManufacturingDate,
            ExpiryDate = dto.ExpiryDate,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
            CreatedBy = createdBy,
            IsDeleted = false
        };

        _context.Products.Add(product);

        if (dto.ImageUrls?.Any() == true)
        {
            var images = dto.ImageUrls
                .Where(u => !string.IsNullOrWhiteSpace(u))
                .Select((url, index) => new ProductImage
                {
                    ProductImageId = Guid.NewGuid(),
                    ProductId = product.ProductId,
                    ImageUrl = url.Trim(),
                    IsPrimary = index == 0,
                    UploadedAt = now
                }).ToList();

            _context.ProductImages.AddRange(images);
        }

        if (dto.InitialStock > 0)
        {
            _context.StockMovements.Add(new StockMovement
            {
                StockMovementId = Guid.NewGuid(),
                ProductId = product.ProductId,
                PreviousQuantity = 0,
                QuantityChanged = dto.InitialStock,
                NewQuantity = dto.InitialStock,
                TransactionType = "In",
                Reason = "Initial Stock",
                ReferenceNumber = productCode,
                UpdatedBy = createdBy,
                CreatedAt = now
            });
        }

        await _context.SaveChangesAsync();

        return (await GetProductByIdAsync(product.ProductId))!;
    }

    public async Task<ProductDto> UpdateProductAsync(UpdateProductDto dto, Guid updatedBy)
    {
        if (dto.PurchasePrice < 0 || dto.MRP <= 0 || dto.SellingPrice <= 0)
            throw new InvalidOperationException("Prices must be valid positive values.");

        if (dto.SellingPrice > dto.MRP)
            throw new InvalidOperationException("Selling Price cannot exceed MRP.");

        var product = await _context.Products
            .Include(p => p.ProductImages)
            .FirstOrDefaultAsync(p => p.ProductId == dto.ProductId && !p.IsDeleted);

        if (product == null)
            throw new KeyNotFoundException("Product not found");

        var (brandId, brandName) = await ResolveOrCreateBrandAsync(dto.BrandId, dto.Brand, updatedBy);
        var now = DateTime.UtcNow;

        product.ProductName = dto.ProductName.Trim();
        product.CategoryId = dto.CategoryId;
        product.BrandId = brandId;
        product.Brand = brandName;
        product.SizeOrWeight = dto.SizeOrWeight?.Trim() ?? product.SizeOrWeight;
        product.Description = dto.Description?.Trim();
        product.PurchasePrice = dto.PurchasePrice;
        product.MRP = dto.MRP;
        product.SellingPrice = dto.SellingPrice;
        product.MinimumStockLevel = dto.MinimumStockLevel;
        product.Unit = string.IsNullOrWhiteSpace(dto.Unit) ? product.Unit : dto.Unit.Trim();
        product.GstRate = dto.GstRate;
        product.Barcode = dto.Barcode ?? product.Barcode;
        product.BatchNumber = dto.BatchNumber;
        product.ManufacturingDate = dto.ManufacturingDate;
        product.ExpiryDate = dto.ExpiryDate;
        product.IsActive = dto.IsActive;
        product.UpdatedAt = now;
        product.UpdatedBy = updatedBy;

        if (dto.CurrentStock.HasValue && dto.CurrentStock.Value != product.CurrentStock)
        {
            if (dto.CurrentStock.Value < 0)
                throw new InvalidOperationException("Stock quantity cannot be negative.");

            var prev = product.CurrentStock;
            var diff = dto.CurrentStock.Value - prev;
            product.CurrentStock = dto.CurrentStock.Value;

            _context.StockMovements.Add(new StockMovement
            {
                StockMovementId = Guid.NewGuid(),
                ProductId = product.ProductId,
                PreviousQuantity = prev,
                QuantityChanged = diff,
                NewQuantity = product.CurrentStock,
                TransactionType = "Adjustment",
                Reason = "Product edit stock update",
                ReferenceNumber = product.ProductCode,
                UpdatedBy = updatedBy,
                CreatedAt = now
            });
        }

        if (dto.ImageUrls != null)
        {
            if (product.ProductImages?.Any() == true)
                _context.ProductImages.RemoveRange(product.ProductImages);

            var validUrls = dto.ImageUrls.Where(u => !string.IsNullOrWhiteSpace(u)).ToList();
            if (validUrls.Any())
            {
                var images = validUrls.Select((url, index) => new ProductImage
                {
                    ProductImageId = Guid.NewGuid(),
                    ProductId = product.ProductId,
                    ImageUrl = url.Trim(),
                    IsPrimary = index == 0,
                    UploadedAt = now
                }).ToList();
                _context.ProductImages.AddRange(images);
            }
        }

        await _context.SaveChangesAsync();

        return (await GetProductByIdAsync(product.ProductId))!;
    }

    public async Task<bool> DeleteProductAsync(Guid productId)
    {
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.ProductId == productId && !p.IsDeleted);

        if (product == null)
            return false;

        // Safe soft-delete preserves historical SaleItems & StockMovements
        var now = DateTime.UtcNow;
        product.IsDeleted = true;
        product.IsActive = false;
        product.DeletedAt = now;
        product.UpdatedAt = now;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateStockAsync(Guid productId, int quantityChange, string reason, Guid updatedBy = default, string? transactionType = null, string? referenceNumber = null)
    {
        var product = await _context.Products
            .FirstOrDefaultAsync(p => p.ProductId == productId && !p.IsDeleted);

        if (product == null)
            return false;

        var previousQuantity = product.CurrentStock;
        var newQuantity = previousQuantity + quantityChange;
        if (newQuantity < 0)
            throw new InvalidOperationException($"Insufficient stock. Current stock is {previousQuantity}.");

        product.CurrentStock = newQuantity;
        product.UpdatedAt = DateTime.UtcNow;
        if (updatedBy != Guid.Empty)
            product.UpdatedBy = updatedBy;

        var resolvedType = string.IsNullOrWhiteSpace(transactionType)
            ? (quantityChange >= 0 ? "In" : "Out")
            : transactionType;

        var stockMovement = new StockMovement
        {
            StockMovementId = Guid.NewGuid(),
            ProductId = productId,
            PreviousQuantity = previousQuantity,
            QuantityChanged = quantityChange,
            NewQuantity = newQuantity,
            TransactionType = resolvedType,
            Reason = string.IsNullOrWhiteSpace(reason) ? "Manual Stock Update" : reason.Trim(),
            ReferenceNumber = referenceNumber ?? product.ProductCode,
            UpdatedBy = updatedBy,
            CreatedAt = DateTime.UtcNow
        };

        _context.StockMovements.Add(stockMovement);
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<IEnumerable<StockMovementDto>> GetStockMovementsAsync(
        Guid? productId = null,
        int count = 200,
        DateTime? fromDate = null,
        DateTime? toDate = null,
        string? transactionType = null)
    {
        count = Math.Clamp(count, 1, 1000);

        var query = _context.StockMovements
            .AsNoTracking()
            .AsQueryable();

        if (productId.HasValue)
            query = query.Where(sm => sm.ProductId == productId.Value);

        if (fromDate.HasValue)
        {
            var fromUtc = fromDate.Value.Kind == DateTimeKind.Local
                ? fromDate.Value.ToUniversalTime().Date
                : fromDate.Value.Date;
            var fromBound = new DateTime(fromUtc.Year, fromUtc.Month, fromUtc.Day, 0, 0, 0, DateTimeKind.Utc);
            query = query.Where(sm => sm.CreatedAt >= fromBound);
        }

        if (toDate.HasValue)
        {
            var toUtc = toDate.Value.Kind == DateTimeKind.Local
                ? toDate.Value.ToUniversalTime().Date
                : toDate.Value.Date;
            var toExclusive = new DateTime(toUtc.Year, toUtc.Month, toUtc.Day, 0, 0, 0, DateTimeKind.Utc).AddDays(1);
            query = query.Where(sm => sm.CreatedAt < toExclusive);
        }

        if (!string.IsNullOrWhiteSpace(transactionType) && !string.Equals(transactionType.Trim(), "all", StringComparison.OrdinalIgnoreCase))
        {
            var typeLower = transactionType.Trim().ToLowerInvariant();
            query = query.Where(sm => sm.TransactionType.ToLower() == typeLower);
        }

        var movements = await query
            .OrderByDescending(sm => sm.CreatedAt)
            .Take(count)
            .Select(m => new StockMovementDto
            {
                StockMovementId = m.StockMovementId,
                ProductId = m.ProductId,
                ProductCode = m.Product != null ? m.Product.ProductCode : string.Empty,
                ProductName = m.Product != null ? m.Product.ProductName : string.Empty,
                SKU = m.Product != null ? m.Product.SKU : string.Empty,
                Brand = m.Product != null ? m.Product.Brand : string.Empty,
                PreviousQuantity = m.PreviousQuantity,
                QuantityChanged = m.QuantityChanged,
                NewQuantity = m.NewQuantity,
                TransactionType = m.TransactionType,
                Reason = m.Reason,
                ReferenceNumber = m.ReferenceNumber,
                UpdatedByName = m.UpdatedBy == Guid.Empty
                    ? "System"
                    : (_context.Users.Where(u => u.UserId == m.UpdatedBy).Select(u => u.FullName).FirstOrDefault() ?? "System"),
                CreatedAt = m.CreatedAt
            })
            .ToListAsync();

        return movements;
    }

    private async Task<(Guid? brandId, string brandName)> ResolveOrCreateBrandAsync(Guid? brandId, string brandName, Guid userId)
    {
        if (brandId.HasValue)
        {
            var existingById = await _context.Brands.FirstOrDefaultAsync(b => b.BrandId == brandId.Value);
            if (existingById != null)
                return (existingById.BrandId, existingById.BrandName);
        }

        var trimmed = (brandName ?? string.Empty).Trim();
        if (string.IsNullOrEmpty(trimmed))
            throw new InvalidOperationException("Brand is required.");

        var existingByName = await _context.Brands.FirstOrDefaultAsync(b => b.BrandName.ToLower() == trimmed.ToLower());
        if (existingByName != null)
            return (existingByName.BrandId, existingByName.BrandName);

        var now = DateTime.UtcNow;
        var newBrand = new Brand
        {
            BrandId = Guid.NewGuid(),
            BrandName = trimmed,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now,
            CreatedBy = userId
        };
        _context.Brands.Add(newBrand);
        return (newBrand.BrandId, newBrand.BrandName);
    }

    private async Task<string> GenerateUniqueProductCodeAsync()
    {
        var count = await _context.Products.CountAsync() + 1;
        var code = $"PRD-{count.ToString().PadLeft(4, '0')}";
        while (await _context.Products.AnyAsync(p => p.ProductCode == code))
        {
            count++;
            code = $"PRD-{count.ToString().PadLeft(4, '0')}";
        }
        return code;
    }

    private async Task<string> GenerateUniqueSkuAsync(string categoryName, string brandName)
    {
        var catPrefix = new string(categoryName.Where(char.IsLetterOrDigit).Take(3).ToArray()).ToUpperInvariant().PadRight(3, 'X');
        var brandPrefix = new string(brandName.Where(char.IsLetterOrDigit).Take(3).ToArray()).ToUpperInvariant().PadRight(3, 'X');
        var count = await _context.Products.CountAsync() + 1;
        var sku = $"{catPrefix}-{brandPrefix}-{count.ToString().PadLeft(4, '0')}";
        while (await _context.Products.AnyAsync(p => p.SKU == sku))
        {
            count++;
            sku = $"{catPrefix}-{brandPrefix}-{count.ToString().PadLeft(4, '0')}";
        }
        return sku;
    }

    private static ProductDto MapToProductDto(Product product)
    {
        var urls = product.ProductImages?
            .OrderByDescending(pi => pi.IsPrimary)
            .Select(pi => pi.ImageUrl)
            .ToList() ?? new List<string>();

        var margin = product.SellingPrice - product.PurchasePrice;
        var marginPct = product.PurchasePrice > 0
            ? Math.Round((margin / product.PurchasePrice) * 100m, 2)
            : 0m;

        return new ProductDto
        {
            ProductId = product.ProductId,
            ProductCode = product.ProductCode,
            ProductName = product.ProductName,
            SKU = product.SKU,
            CategoryId = product.CategoryId,
            CategoryName = product.Category?.CategoryName,
            BrandId = product.BrandId,
            Brand = product.Brand,
            SizeOrWeight = product.SizeOrWeight,
            Description = product.Description,
            PurchasePrice = product.PurchasePrice,
            MRP = product.MRP,
            SellingPrice = product.SellingPrice,
            ProfitMargin = margin,
            ProfitMarginPercent = marginPct,
            CurrentStock = product.CurrentStock,
            MinimumStockLevel = product.MinimumStockLevel,
            Unit = product.Unit,
            GstRate = product.GstRate,
            Barcode = product.Barcode,
            BatchNumber = product.BatchNumber,
            ManufacturingDate = product.ManufacturingDate,
            ExpiryDate = product.ExpiryDate,
            IsActive = product.IsActive,
            CreatedAt = product.CreatedAt,
            PrimaryImageUrl = urls.FirstOrDefault(),
            ImageUrls = urls
        };
    }
}
