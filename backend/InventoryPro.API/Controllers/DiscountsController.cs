using InventoryPro.Application.DTOs;
using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DiscountsController : ControllerBase
{
    private readonly IDiscountService _discountService;

    public DiscountsController(IDiscountService discountService)
    {
        _discountService = discountService;
    }

    [HttpGet]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> GetAllDiscounts()
    {
        var discounts = await _discountService.GetAllDiscountsAsync();
        return Ok(discounts);
    }

    [HttpGet("active")]
    [Authorize(Roles = "Admin,Manager,Staff")]
    public async Task<IActionResult> GetActiveDiscounts()
    {
        var discounts = await _discountService.GetActiveDiscountsAsync();
        return Ok(discounts);
    }

    [HttpGet("{discountId}")]
    [Authorize(Roles = "Admin,Manager,Staff")]
    public async Task<IActionResult> GetDiscount(Guid discountId)
    {
        var discount = await _discountService.GetDiscountByIdAsync(discountId);
        if (discount == null) return NotFound();
        return Ok(discount);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateDiscount([FromBody] CreateDiscountDto dto)
    {
        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
            var discount = await _discountService.CreateDiscountAsync(dto, userId);
            return CreatedAtAction(nameof(GetDiscount), new { discountId = discount.DiscountId }, discount);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{discountId}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateDiscount(Guid discountId, [FromBody] UpdateDiscountDto dto)
    {
        if (discountId != dto.DiscountId)
            return BadRequest(new { message = "Discount ID mismatch." });

        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
            var discount = await _discountService.UpdateDiscountAsync(dto, userId);
            return Ok(discount);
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

    [HttpPost("{discountId}/toggle")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ToggleDiscount(Guid discountId)
    {
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
        var result = await _discountService.ToggleDiscountStatusAsync(discountId, userId);
        if (!result) return NotFound();
        return Ok(new { message = "Discount status toggled." });
    }

    [HttpDelete("{discountId}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteDiscount(Guid discountId)
    {
        var deleted = await _discountService.DeleteDiscountAsync(discountId);
        if (!deleted) return NotFound();
        return NoContent();
    }
}
