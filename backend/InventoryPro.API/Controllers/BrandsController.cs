using InventoryPro.Application.DTOs;
using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BrandsController : ControllerBase
{
    private readonly IBrandService _brandService;

    public BrandsController(IBrandService brandService)
    {
        _brandService = brandService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllBrands()
    {
        var brands = await _brandService.GetAllBrandsAsync();
        return Ok(brands);
    }

    [HttpGet("{brandId}")]
    public async Task<IActionResult> GetBrand(Guid brandId)
    {
        var brand = await _brandService.GetBrandByIdAsync(brandId);
        if (brand == null) return NotFound();
        return Ok(brand);
    }

    [HttpPost]
    [Authorize(Roles = "Manager,Admin")]
    public async Task<IActionResult> CreateBrand([FromBody] CreateBrandDto dto)
    {
        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
            var brand = await _brandService.CreateBrandAsync(dto, userId);
            return CreatedAtAction(nameof(GetBrand), new { brandId = brand.BrandId }, brand);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{brandId}")]
    [Authorize(Roles = "Manager,Admin")]
    public async Task<IActionResult> UpdateBrand(Guid brandId, [FromBody] UpdateBrandDto dto)
    {
        if (brandId != dto.BrandId)
            return BadRequest(new { message = "Brand ID mismatch." });

        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
            var brand = await _brandService.UpdateBrandAsync(dto, userId);
            return Ok(brand);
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

    [HttpDelete("{brandId}")]
    [Authorize(Roles = "Manager,Admin")]
    public async Task<IActionResult> DeleteBrand(Guid brandId)
    {
        try
        {
            var deleted = await _brandService.DeleteBrandAsync(brandId);
            if (!deleted) return NotFound();
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
