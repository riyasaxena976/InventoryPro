using InventoryPro.Application.DTOs;

namespace InventoryPro.Application.Services;

public interface IPaymentService
{
    Task<SaleResponseDto> ProcessBillingAsync(CreateSaleDto createSaleDto, Guid createdBy);
    Task<InvoiceDto?> GetInvoiceAsync(string invoiceNumber);
    Task<IEnumerable<SaleDto>> GetSalesHistoryAsync(Guid? staffUserId = null, int count = 100);
    Task<(bool success, string message)> CancelSaleAsync(Guid saleId, Guid cancelledBy, string reason);
    Task<bool> GenerateQRCodeAsync(decimal amount);
}
