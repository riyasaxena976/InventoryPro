using InventoryPro.Domain.Entities;
using InventoryPro.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SettingsController : ControllerBase
{
    private readonly InventoryProDbContext _context;

    public SettingsController(InventoryProDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetSettings()
    {
        var settings = await _context.ShopSettings.AsNoTracking().FirstOrDefaultAsync();
        if (settings == null)
        {
            settings = new ShopSettings
            {
                ShopSettingsId = Guid.NewGuid(),
                ShopName = "InventoryPro Store",
                OwnerName = "Store Owner",
                AdministratorName = "System Administrator",
                ShopAddress = "123 Main Street",
                City = "Bengaluru",
                State = "Karnataka",
                PinCode = "560001",
                ContactNumber = "+919876543210",
                Email = "admin@inventorypro.com",
                GSTIN = "27AABCU9603R1Z0",
                Currency = "INR",
                UPIMerchantId = "inventorypro@upi",
                DefaultGSTRate = 0,
                LowStockAlertThreshold = 10,
                PurchaseApprovalLimit = 50000,
                UpdatedAt = DateTime.UtcNow
            };
            _context.ShopSettings.Add(settings);
            await _context.SaveChangesAsync();
        }
        return Ok(settings);
    }

    [HttpPut]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateSettings([FromBody] UpdateShopSettingsDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.ShopName) || string.IsNullOrWhiteSpace(dto.ContactNumber))
            return BadRequest(new { message = "Store Name and Mobile Number are required." });

        var settings = await _context.ShopSettings.FirstOrDefaultAsync();
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());

        if (settings == null)
        {
            settings = new ShopSettings { ShopSettingsId = Guid.NewGuid() };
            _context.ShopSettings.Add(settings);
        }

        settings.ShopName = dto.ShopName.Trim();
        settings.OwnerName = dto.OwnerName?.Trim();
        settings.AdministratorName = dto.AdministratorName?.Trim();
        settings.ShopAddress = dto.ShopAddress?.Trim() ?? string.Empty;
        settings.City = dto.City?.Trim();
        settings.State = dto.State?.Trim();
        settings.PinCode = dto.PinCode?.Trim();
        settings.ContactNumber = dto.ContactNumber.Trim();
        settings.Email = dto.Email?.Trim();
        settings.GSTIN = dto.GSTIN?.Trim();
        settings.UPIMerchantId = dto.UPIMerchantId?.Trim();
        settings.LowStockAlertThreshold = dto.LowStockAlertThreshold;
        settings.PurchaseApprovalLimit = dto.PurchaseApprovalLimit;
        settings.UpdatedAt = DateTime.UtcNow;
        settings.UpdatedBy = userId;

        await _context.SaveChangesAsync();
        return Ok(settings);
    }
}

public class UpdateShopSettingsDto
{
    public string ShopName { get; set; } = string.Empty;
    public string? OwnerName { get; set; }
    public string? AdministratorName { get; set; }
    public string ShopAddress { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? State { get; set; }
    public string? PinCode { get; set; }
    public string ContactNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? GSTIN { get; set; }
    public string? UPIMerchantId { get; set; }
    public int LowStockAlertThreshold { get; set; } = 10;
    public decimal PurchaseApprovalLimit { get; set; } = 50000;
}
