using InventoryPro.Application.DTOs;
using InventoryPro.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace InventoryPro.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BillingController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public BillingController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpPost("create-sale")]
    [Authorize(Roles = "Staff")]
    public async Task<IActionResult> CreateSale([FromBody] CreateSaleDto dto)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
        var result = await _paymentService.ProcessBillingAsync(dto, userId);

        if (!result.Success)
            return BadRequest(new { message = result.Message });

        return Ok(result);
    }

    [HttpGet("history")]
    [Authorize(Roles = "Staff,Manager,Admin")]
    public async Task<IActionResult> GetSalesHistory([FromQuery] int count = 100)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());

        Guid? filterStaffId = role == "Staff" ? userId : null;
        var history = await _paymentService.GetSalesHistoryAsync(filterStaffId, count);
        return Ok(history);
    }

    [HttpPost("{saleId}/cancel")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> CancelSale(Guid saleId, [FromBody] CancelSaleDto dto)
    {
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? Guid.Empty.ToString());
        var (success, message) = await _paymentService.CancelSaleAsync(saleId, userId, dto?.Reason ?? "Refund/Cancellation");
        if (!success)
            return BadRequest(new { message });

        return Ok(new { message });
    }

    [HttpGet("invoice/{invoiceNumber}")]
    [Authorize(Roles = "Staff,Admin,Manager")]
    public async Task<IActionResult> GetInvoice(string invoiceNumber)
    {
        var invoice = await _paymentService.GetInvoiceAsync(invoiceNumber);
        if (invoice == null)
            return NotFound();

        return Ok(invoice);
    }

    [HttpPost("generate-qr")]
    [Authorize(Roles = "Staff")]
    public async Task<IActionResult> GenerateQRCode([FromBody] GenerateQRDto dto)
    {
        var result = await _paymentService.GenerateQRCodeAsync(dto.Amount);
        return Ok(new { success = result });
    }
}

public class GenerateQRDto
{
    public decimal Amount { get; set; }
}
