using InventoryPro.Application.DTOs;
using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<ProductsController> _logger;

    public ProductsController(
        IProductService productService,
        IWebHostEnvironment env,
        ILogger<ProductsController> logger)
    {
        _productService = productService;
        _env = env;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllProducts(
        [FromQuery] bool includeInactive = false,
        [FromQuery] string? search = null,
        [FromQuery] Guid? categoryId = null,
        [FromQuery] string? brand = null,
        [FromQuery] string? stockStatus = null)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        if (role == "Staff")
        {
            // Enforce backend restriction: never expose PurchasePrice or ProfitMargin to Staff
            var staffProducts = await _productService.GetStaffProductsAsync(search, categoryId);
            return Ok(staffProducts);
        }

        var products = await _productService.GetAllProductsAsync(includeInactive, search, categoryId, brand, stockStatus);
        return Ok(products);
    }

    [HttpGet("staff-catalog")]
    [Authorize(Roles = "Staff,Manager,Admin")]
    public async Task<IActionResult> GetStaffCatalog([FromQuery] string? search = null, [FromQuery] Guid? categoryId = null)
    {
        var products = await _productService.GetStaffProductsAsync(search, categoryId);
        return Ok(products);
    }

    [HttpGet("{productId}")]
    public async Task<IActionResult> GetProduct(Guid productId)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var product = await _productService.GetProductByIdAsync(productId);
        if (product == null)
            return NotFound();

        if (role == "Staff")
        {
            return Ok(new StaffProductDto
            {
                ProductId = product.ProductId,
                ProductCode = product.ProductCode,
                ProductName = product.ProductName,
                SKU = product.SKU,
                CategoryId = product.CategoryId,
                CategoryName = product.CategoryName,
                Brand = product.Brand,
                SizeOrWeight = product.SizeOrWeight,
                MRP = product.MRP,
                SellingPrice = product.SellingPrice,
                CurrentStock = product.CurrentStock,
                Unit = product.Unit,
                IsActive = product.IsActive,
                PrimaryImageUrl = product.PrimaryImageUrl,
                ImageUrls = product.ImageUrls
            });
        }

        return Ok(product);
    }

    [HttpGet("by-sku/{sku}")]
    public async Task<IActionResult> GetProductBySKU(string sku)
    {
        var product = await _productService.GetProductBySKUAsync(sku);
        if (product == null)
            return NotFound();

        return Ok(product);
    }

    [HttpGet("category/{categoryId}")]
    public async Task<IActionResult> GetProductsByCategory(Guid categoryId)
    {
        var products = await _productService.GetProductsByCategoryAsync(categoryId);
        return Ok(products);
    }

    [HttpGet("low-stock")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetLowStockProducts()
    {
        try
        {
            var products = await _productService.GetLowStockProductsAsync();
            return Ok(products);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Products low-stock API failed.");
            return StatusCode(500, new { message = "Failed to load low-stock products." });
        }
    }

    [HttpGet("out-of-stock")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetOutOfStockProducts()
    {
        try
        {
            var products = await _productService.GetOutOfStockProductsAsync();
            return Ok(products);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Products out-of-stock API failed.");
            return StatusCode(500, new { message = "Failed to load out-of-stock products." });
        }
    }

    [HttpGet("stock-movements")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetStockMovements(
        [FromQuery] Guid? productId = null,
        [FromQuery] int count = 200,
        [FromQuery] DateTime? fromDate = null,
        [FromQuery] DateTime? toDate = null,
        [FromQuery] string? transactionType = null)
    {
        try
        {
            var movements = await _productService.GetStockMovementsAsync(productId, count, fromDate, toDate, transactionType);
            return Ok(movements);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Stock movements API failed.");
            return StatusCode(500, new { message = "Failed to load stock movements." });
        }
    }

    [HttpPost("upload-image")]
    [Authorize(Roles = "Manager")]
    public async Task<IActionResult> UploadImage(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No image file provided." });

        var allowed = new[] { ".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif" };
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowed.Contains(ext))
            return BadRequest(new { message = "Unsupported image format. Use JPG, PNG, WEBP, or SVG." });

        var webRoot = string.IsNullOrWhiteSpace(_env.WebRootPath)
            ? Path.Combine(_env.ContentRootPath, "wwwroot")
            : _env.WebRootPath;

        var uploadDir = Path.Combine(webRoot, "uploads", "products");
        Directory.CreateDirectory(uploadDir);

        var fileName = $"{Guid.NewGuid():N}{ext}";
        var filePath = Path.Combine(uploadDir, fileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        var imageUrl = $"/uploads/products/{fileName}";
        return Ok(new { imageUrl });
    }

    [HttpPost]
    [Authorize(Roles = "Manager")]
    public async Task<IActionResult> CreateProduct([FromBody] CreateProductDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
            var product = await _productService.CreateProductAsync(dto, userId);
            return CreatedAtAction(nameof(GetProduct), new { productId = product.ProductId }, product);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{productId}")]
    [Authorize(Roles = "Manager")]
    public async Task<IActionResult> UpdateProduct(Guid productId, [FromBody] UpdateProductDto dto)
    {
        if (dto.ProductId == Guid.Empty)
            dto.ProductId = productId;
        else if (productId != dto.ProductId)
            return BadRequest(new { message = "Product ID mismatch" });

        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());

        try
        {
            var product = await _productService.UpdateProductAsync(dto, userId);
            return Ok(product);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{productId}")]
    [Authorize(Roles = "Manager,Admin")]
    public async Task<IActionResult> DeleteProduct(Guid productId)
    {
        var result = await _productService.DeleteProductAsync(productId);
        if (!result)
            return NotFound();

        return Ok(new { message = "Product deleted successfully." });
    }

    [HttpPut("{productId}/stock")]
    [Authorize(Roles = "Manager")]
    public async Task<IActionResult> UpdateStock(Guid productId, [FromBody] UpdateStockRequestDto dto)
    {
        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
            var qtyChange = dto.QuantityChange;
            if (!string.IsNullOrWhiteSpace(dto.TransactionType))
            {
                if (dto.TransactionType == "Out" && qtyChange > 0)
                    qtyChange = -qtyChange;
                else if (dto.TransactionType == "In" && qtyChange < 0)
                    qtyChange = Math.Abs(qtyChange);
            }

            var result = await _productService.UpdateStockAsync(
                productId,
                qtyChange,
                dto.Reason,
                userId,
                dto.TransactionType,
                dto.ReferenceNumber);

            if (!result)
                return NotFound();

            return Ok(new { message = "Stock updated successfully" });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}

public class UpdateStockRequestDto
{
    public int QuantityChange { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? TransactionType { get; set; } // In, Out, Adjustment
    public string? ReferenceNumber { get; set; }
}
