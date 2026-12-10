import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-billing-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="billing-history">
      <div class="page-header no-print">
        <div>
          <h1>{{ role === 'Staff' ? 'My Billing History' : 'Store Billing History' }}</h1>
          <p class="subtitle">View invoices, payment details, and print receipts</p>
        </div>
        <button class="btn btn-secondary" type="button" (click)="loadHistory()">↻ Refresh</button>
      </div>

      <div *ngIf="feedback" class="alert no-print" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <div class="filter-bar no-print">
        <input type="text" [(ngModel)]="searchTerm" placeholder="Search by Invoice #, Customer Name, Mobile, or Staff..." class="search-grow" />
        <select [(ngModel)]="statusFilter">
          <option value="all">All Invoices</option>
          <option value="Completed">Completed</option>
          <option value="Refunded">Refunded / Cancelled</option>
        </select>
      </div>

      <div class="table-responsive no-print" *ngIf="!loading">
        <table>
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Date &amp; Time</th>
              <th>Customer</th>
              <th>Billed By</th>
              <th>Items</th>
              <th>Discount</th>
              <th>Grand Total</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of filteredSales">
              <td><strong>{{ s.invoiceNumber }}</strong></td>
              <td>{{ s.saleDate | date: 'dd/MM/yyyy hh:mm a' }}</td>
              <td>
                <strong>{{ s.customerName }}</strong>
                <div class="muted-sub">{{ s.customerMobile || 'Walk-in' }}</div>
              </td>
              <td>
                {{ s.staffName }}
                <div class="muted-sub">{{ s.staffCode }}</div>
              </td>
              <td>{{ s.items?.length || 0 }} items</td>
              <td>-₹{{ s.discountAmount | number: '1.2-2' }}</td>
              <td><strong>₹{{ s.grandTotal | number: '1.2-2' }}</strong></td>
              <td><span class="badge badge-info">{{ s.paymentMethod }}</span></td>
              <td>
                <span class="badge" [ngClass]="'badge-' + s.saleStatus.toLowerCase()">
                  {{ s.saleStatus }}
                </span>
              </td>
              <td>
                <div class="actions">
                  <button type="button" class="btn btn-sm btn-secondary" (click)="viewInvoice(s.invoiceNumber)">Invoice</button>
                  <button
                    *ngIf="role === 'Admin' && s.saleStatus === 'Completed'"
                    type="button"
                    class="btn btn-sm btn-danger"
                    (click)="openCancelModal(s)">
                    Refund
                  </button>
                </div>
              </td>
            </tr>
            <tr *ngIf="filteredSales.length === 0">
              <td colspan="10" class="empty-cell">No billing records found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Invoice Modal -->
      <div class="modal-backdrop" *ngIf="selectedInvoice">
        <div class="modal-dialog" style="max-width: 720px;">
          <div class="modal-header no-print">
            <h2>Invoice {{ selectedInvoice.invoiceNumber }}</h2>
            <button type="button" class="close-btn" (click)="selectedInvoice = null">×</button>
          </div>
          <div class="modal-body invoice-sheet">
            <div class="inv-head">
              <h2>{{ selectedInvoice.shopName }}</h2>
              <p>{{ selectedInvoice.shopAddress }}</p>
              <p>Phone: {{ selectedInvoice.shopContact }} | GSTIN: {{ selectedInvoice.gstin }}</p>
            </div>
            <div class="inv-meta">
              <div>
                <p><strong>Invoice No:</strong> {{ selectedInvoice.invoiceNumber }}</p>
                <p><strong>Date:</strong> {{ selectedInvoice.invoiceDate | date: 'dd/MM/yyyy hh:mm a' }}</p>
                <p><strong>Payment:</strong> {{ selectedInvoice.paymentMethod }} ({{ selectedInvoice.saleStatus }})</p>
              </div>
              <div>
                <p><strong>Customer:</strong> {{ selectedInvoice.customerName }}</p>
                <p><strong>Mobile:</strong> {{ selectedInvoice.customerPhone || '-' }}</p>
                <p><strong>Staff:</strong> {{ selectedInvoice.staffName }} ({{ selectedInvoice.staffId }})</p>
              </div>
            </div>
            <div class="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Disc</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of selectedInvoice.items">
                    <td>{{ item.productCode }}</td>
                    <td>{{ item.productName }} ({{ item.brand }})</td>
                    <td>{{ item.quantity }}</td>
                    <td>₹{{ item.unitPrice | number: '1.2-2' }}</td>
                    <td>₹{{ item.discountAmount | number: '1.2-2' }}</td>
                    <td><strong>₹{{ item.lineTotal | number: '1.2-2' }}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="inv-totals">
              <div><span>Subtotal:</span><strong>₹{{ selectedInvoice.subTotal | number: '1.2-2' }}</strong></div>
              <div><span>Discount {{ selectedInvoice.appliedDiscountName ? '(' + selectedInvoice.appliedDiscountName + ')' : '' }}:</span><strong>-₹{{ selectedInvoice.discountAmount | number: '1.2-2' }}</strong></div>
              <div class="grand"><span>Grand Total:</span><strong>₹{{ selectedInvoice.grandTotal | number: '1.2-2' }}</strong></div>
            </div>
          </div>
          <div class="modal-footer no-print">
            <button type="button" class="btn btn-outline" (click)="selectedInvoice = null">Close</button>
            <button type="button" class="btn btn-primary" (click)="printInvoice()">🖨️ Print Invoice</button>
          </div>
        </div>
      </div>

      <!-- Refund / Cancel Modal -->
      <div class="modal-backdrop" *ngIf="cancelTarget">
        <div class="modal-dialog" style="max-width: 440px;">
          <div class="modal-header">
            <h2>Refund &amp; Restore Stock</h2>
            <button type="button" class="close-btn" (click)="cancelTarget = null">×</button>
          </div>
          <div class="modal-body">
            <p class="mb-2">Cancel invoice <strong>{{ cancelTarget.invoiceNumber }}</strong> (₹{{ cancelTarget.grandTotal | number: '1.2-2' }}) and restore all item quantities to inventory?</p>
            <div class="form-group">
              <label>Cancellation / Refund Reason</label>
              <input type="text" [(ngModel)]="cancelReason" placeholder="e.g. Customer return" />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" (click)="cancelTarget = null">Close</button>
            <button type="button" class="btn btn-danger" (click)="confirmCancel()">Confirm Refund</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .billing-history { max-width: 1360px; margin: 0 auto; }
    .muted-sub { font-size: 11.5px; color: var(--text-muted); }
    .actions { display: flex; gap: 6px; }
    .empty-cell { text-align: center; padding: 36px; color: var(--text-muted); }
    .inv-head { text-align: center; border-bottom: 2px solid var(--border-color); padding-bottom: 12px; margin-bottom: 14px; }
    .inv-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-bottom: 16px; font-size: 13px; p { margin: 2px 0; } }
    .inv-totals {
      margin-top: 14px;
      margin-left: auto;
      max-width: 300px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      div { display: flex; justify-content: space-between; font-size: 14px; }
      .grand { font-size: 17px; padding-top: 6px; border-top: 2px solid var(--border-color); color: var(--text-heading); }
    }
  `]
})
export class BillingHistoryComponent implements OnInit {
  sales: any[] = [];
  searchTerm = '';
  statusFilter = 'all';
  loading = true;
  role = '';
  selectedInvoice: any = null;
  cancelTarget: any = null;
  cancelReason = '';
  feedback = '';
  feedbackError = false;

  constructor(private apiService: ApiService, private authService: AuthService) {}

  ngOnInit(): void {
    this.role = this.authService.getUserRole();
    this.loadHistory();
  }

  loadHistory(): void {
    this.loading = true;
    this.apiService.getSalesHistory(150).subscribe({
      next: (data) => {
        this.sales = data || [];
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  get filteredSales(): any[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.sales.filter(s => {
      const matchSearch = !q ||
        s.invoiceNumber.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        (s.customerMobile || '').toLowerCase().includes(q) ||
        (s.staffName || '').toLowerCase().includes(q);
      const matchStatus = this.statusFilter === 'all' || s.saleStatus === this.statusFilter;
      return matchSearch && matchStatus;
    });
  }

  viewInvoice(invoiceNumber: string): void {
    this.apiService.getInvoice(invoiceNumber).subscribe(inv => this.selectedInvoice = inv);
  }

  openCancelModal(sale: any): void {
    this.cancelTarget = sale;
    this.cancelReason = 'Customer return / approved cancellation';
  }

  confirmCancel(): void {
    if (!this.cancelTarget) return;
    this.apiService.cancelSale(this.cancelTarget.saleId, this.cancelReason).subscribe({
      next: (res) => {
        this.feedback = res.message || 'Sale refunded and stock restored.';
        this.feedbackError = false;
        this.cancelTarget = null;
        this.loadHistory();
      },
      error: (err) => {
        this.feedback = err.error?.message || 'Failed to refund invoice.';
        this.feedbackError = true;
      }
    });
  }

  printInvoice(): void {
    window.print();
  }
}
