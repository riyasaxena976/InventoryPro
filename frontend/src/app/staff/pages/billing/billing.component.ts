import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';

interface CartItem {
  productId: string;
  productCode: string;
  productName: string;
  brand: string;
  sizeOrWeight: string;
  categoryId: string;
  primaryImageUrl?: string;
  availableStock: number;
  sellingPrice: number;
  quantity: number;
}

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pos-page">
      <div class="page-header no-print">
        <div>
          <h1>POS Billing Counter</h1>
          <p class="subtitle">Search products, apply eligible offers, confirm payment, and generate printable invoices</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" (click)="refreshCatalog()">↻ Refresh Stock</button>
      </div>

      <div *ngIf="feedback" class="alert no-print" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <div class="pos-grid no-print">
        <!-- Left: Available Products Catalog (ONLY Image, Name, Brand, Available Stock, Selling Price, Quantity, Total Price) -->
        <div class="catalog-panel card">
          <div class="filter-bar">
            <input
              type="text"
              [ngModel]="searchTerm"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search by Product Name, Product ID, SKU, or Brand..."
              class="search-grow"
            />
            <select [(ngModel)]="selectedCategory" (ngModelChange)="applyFilter()">
              <option value="">All Categories</option>
              <option *ngFor="let c of categories" [value]="c.categoryId">{{ c.categoryName }}</option>
            </select>
          </div>

          <div class="table-responsive" *ngIf="!loadingCatalog">
            <table>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Product Name</th>
                  <th>Brand</th>
                  <th>Available Stock</th>
                  <th>Selling Price</th>
                  <th>Qty</th>
                  <th>Total Price</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of pagedProducts; trackBy: trackByProductId">
                  <td>
                    <img *ngIf="p.primaryImageUrl" [src]="apiService.resolveImageUrl(p.primaryImageUrl)" alt="" class="thumb" loading="lazy" />
                    <span *ngIf="!p.primaryImageUrl" class="thumb-placeholder">📦</span>
                  </td>
                  <td>
                    <strong>{{ p.productName }}</strong>
                    <div class="muted-sub">{{ p.productCode }} • {{ p.sizeOrWeight }}</div>
                  </td>
                  <td>{{ p.brand }}</td>
                  <td>
                    <span class="badge"
                      [class.badge-success]="p.currentStock > 10"
                      [class.badge-warning]="p.currentStock > 0 && p.currentStock <= 10"
                      [class.badge-danger]="p.currentStock === 0">
                      {{ p.currentStock }}
                    </span>
                  </td>
                  <td><strong>₹{{ p.sellingPrice | number: '1.2-2' }}</strong></td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      [max]="p.currentStock"
                      [(ngModel)]="qtyInputs[p.productId]"
                      class="qty-input"
                      [disabled]="p.currentStock === 0"
                    />
                  </td>
                  <td>
                    <strong>₹{{ ((qtyInputs[p.productId] || 1) * p.sellingPrice) | number: '1.2-2' }}</strong>
                  </td>
                  <td>
                    <button
                      type="button"
                      class="btn btn-sm btn-primary"
                      [disabled]="p.currentStock === 0"
                      (click)="addToCart(p)">
                      {{ p.currentStock === 0 ? 'Out' : '+ Add' }}
                    </button>
                  </td>
                </tr>
                <tr *ngIf="pagedProducts.length === 0">
                  <td colspan="8" class="empty-cell">No matching products found.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="text-center p-3" *ngIf="loadingCatalog">
            <span class="spinner"></span> Loading catalog...
          </div>

          <div class="pagination-bar" *ngIf="filteredProducts.length > pageSize">
            <span>{{ filteredProducts.length }} products</span>
            <div class="page-btns">
              <button type="button" class="btn btn-sm btn-outline" [disabled]="currentPage === 1" (click)="setPage(currentPage - 1)">← Prev</button>
              <span>{{ currentPage }} / {{ totalPages }}</span>
              <button type="button" class="btn btn-sm btn-outline" [disabled]="currentPage >= totalPages" (click)="setPage(currentPage + 1)">Next →</button>
            </div>
          </div>
        </div>

        <!-- Right: Billing Cart & Checkout -->
        <div class="cart-panel card">
          <div class="cart-header">
            <h3>Billing Cart ({{ cart.length }})</h3>
            <button *ngIf="cart.length" type="button" class="btn btn-sm btn-outline" (click)="clearCart()">Clear</button>
          </div>

          <!-- Active Discounts Banner -->
          <div class="offers-box" *ngIf="activeDiscounts.length">
            <small class="offers-title">Active Store Offers:</small>
            <div class="offer-chips">
              <span class="badge badge-success" *ngFor="let d of activeDiscounts">
                🏷️ {{ d.offerName }} ({{ d.discountType === 'Percentage' ? d.discountValue + '%' : '₹' + d.discountValue }})
              </span>
            </div>
          </div>

          <!-- Cart Items -->
          <div class="cart-items" *ngIf="cart.length; else emptyCart">
            <div class="cart-row" *ngFor="let item of cart; trackBy: trackByProductId">
              <div class="cart-item-info">
                <strong>{{ item.productName }}</strong>
                <small>{{ item.brand }} • Stock: {{ item.availableStock }} • ₹{{ item.sellingPrice | number: '1.2-2' }} each</small>
              </div>
              <div class="cart-controls">
                <button type="button" class="qty-btn" (click)="changeCartQty(item, -1)">-</button>
                <span class="qty-val">{{ item.quantity }}</span>
                <button type="button" class="qty-btn" (click)="changeCartQty(item, 1)">+</button>
                <span class="line-total">₹{{ (item.quantity * item.sellingPrice) | number: '1.2-2' }}</span>
                <button type="button" class="remove-btn" (click)="removeFromCart(item.productId)" title="Remove">✕</button>
              </div>
            </div>
          </div>
          <ng-template #emptyCart>
            <div class="empty-cart">Add products from the left catalog to start a bill.</div>
          </ng-template>

          <!-- Customer Details -->
          <div class="checkout-section">
            <div class="grid-2">
              <div class="form-group">
                <label>Customer Name *</label>
                <input type="text" [(ngModel)]="customerName" placeholder="Enter customer name" />
              </div>
              <div class="form-group">
                <label>Customer Mobile</label>
                <input type="text" [(ngModel)]="customerMobile" placeholder="10-digit mobile" />
              </div>
            </div>

            <!-- Bill Discount Selector -->
            <div class="form-group" *ngIf="billDiscounts.length">
              <label>Apply Festival / Bill Offer</label>
              <select [(ngModel)]="selectedDiscountId" (ngModelChange)="recomputeTotals()">
                <option value="">Auto-Apply Best Eligible Offer</option>
                <option *ngFor="let d of billDiscounts" [value]="d.discountId">
                  {{ d.offerName }} - {{ d.discountType === 'Percentage' ? d.discountValue + '%' : '₹' + d.discountValue }}
                  {{ d.minimumBillAmount ? '(Min ₹' + d.minimumBillAmount + ')' : '' }}
                </option>
              </select>
            </div>

            <!-- Payment Method -->
            <div class="form-group">
              <label>Payment Method *</label>
              <div class="payment-options">
                <button type="button" class="pay-pill" [class.active]="paymentMethod === 'Cash'" (click)="paymentMethod = 'Cash'">💵 Cash</button>
                <button type="button" class="pay-pill" [class.active]="paymentMethod === 'UPI'" (click)="paymentMethod = 'UPI'">📱 UPI</button>
                <button type="button" class="pay-pill" [class.active]="paymentMethod === 'QR'" (click)="paymentMethod = 'QR'">🔳 QR Pay</button>
              </div>
            </div>

            <!-- QR Preview -->
            <div class="qr-box" *ngIf="(paymentMethod === 'UPI' || paymentMethod === 'QR') && grandTotal > 0">
              <div class="qr-mock">
                <svg viewBox="0 0 100 100" width="90" height="90">
                  <rect width="100" height="100" fill="#FFFFFF" rx="8"/>
                  <rect x="8" y="8" width="26" height="26" fill="#082B63"/><rect x="13" y="13" width="16" height="16" fill="#FFF"/><rect x="17" y="17" width="8" height="8" fill="#082B63"/>
                  <rect x="66" y="8" width="26" height="26" fill="#082B63"/><rect x="71" y="13" width="16" height="16" fill="#FFF"/><rect x="75" y="17" width="8" height="8" fill="#082B63"/>
                  <rect x="8" y="66" width="26" height="26" fill="#082B63"/><rect x="13" y="71" width="16" height="16" fill="#FFF"/><rect x="17" y="75" width="8" height="8" fill="#082B63"/>
                  <rect x="42" y="12" width="14" height="6" fill="#082B63"/><rect x="42" y="24" width="8" height="14" fill="#082B63"/>
                  <rect x="42" y="44" width="16" height="16" fill="#0866D9"/><rect x="66" y="44" width="10" height="10" fill="#082B63"/>
                  <rect x="12" y="44" width="16" height="10" fill="#082B63"/><rect x="66" y="66" width="24" height="8" fill="#082B63"/>
                  <rect x="46" y="70" width="12" height="20" fill="#082B63"/><rect x="74" y="80" width="16" height="10" fill="#082B63"/>
                </svg>
              </div>
              <div>
                <strong>Scan to Pay ₹{{ grandTotal | number: '1.2-2' }}</strong>
                <small>UPI ID: {{ upiMerchantId }}</small>
              </div>
            </div>

            <!-- Totals Summary -->
            <div class="totals-box">
              <div><span>Subtotal</span><strong>₹{{ subTotal | number: '1.2-2' }}</strong></div>
              <div><span>Discount</span><strong class="disc-val">-₹{{ estimatedDiscount | number: '1.2-2' }}</strong></div>
              <div class="grand-row"><span>Grand Total</span><strong>₹{{ grandTotal | number: '1.2-2' }}</strong></div>
            </div>

            <button
              type="button"
              class="btn btn-success btn-checkout"
              [disabled]="cart.length === 0 || submitting"
              (click)="confirmPaymentAndGenerateBill()">
              {{ submitting ? 'Processing Payment...' : '✓ Confirm Payment & Generate Bill' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Printable Invoice Modal -->
      <div class="modal-backdrop" *ngIf="generatedInvoice">
        <div class="modal-dialog" style="max-width: 720px;">
          <div class="modal-header no-print">
            <h2>Invoice Generated — {{ generatedInvoice.invoiceNumber }}</h2>
            <button type="button" class="close-btn" (click)="generatedInvoice = null">×</button>
          </div>
          <div class="modal-body invoice-sheet">
            <div class="inv-head">
              <h2>{{ generatedInvoice.shopName }}</h2>
              <p>{{ generatedInvoice.shopAddress }}</p>
              <p>Phone: {{ generatedInvoice.shopContact }} | GSTIN: {{ generatedInvoice.gstin }}</p>
            </div>
            <div class="inv-meta">
              <div>
                <p><strong>Invoice No:</strong> {{ generatedInvoice.invoiceNumber }}</p>
                <p><strong>Date &amp; Time:</strong> {{ generatedInvoice.invoiceDate | date: 'dd/MM/yyyy hh:mm a' }}</p>
                <p><strong>Payment Method:</strong> {{ generatedInvoice.paymentMethod }}</p>
              </div>
              <div>
                <p><strong>Customer:</strong> {{ generatedInvoice.customerName }}</p>
                <p><strong>Mobile:</strong> {{ generatedInvoice.customerPhone || '-' }}</p>
                <p><strong>Staff:</strong> {{ generatedInvoice.staffName }} ({{ generatedInvoice.staffId }})</p>
              </div>
            </div>
            <div class="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Product ID</th>
                    <th>Product Name</th>
                    <th>Qty</th>
                    <th>Selling Price</th>
                    <th>Discount</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of generatedInvoice.items">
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
              <div><span>Subtotal</span><strong>₹{{ generatedInvoice.subTotal | number: '1.2-2' }}</strong></div>
              <div><span>Discount {{ generatedInvoice.appliedDiscountName ? '(' + generatedInvoice.appliedDiscountName + ')' : '' }}</span><strong>-₹{{ generatedInvoice.discountAmount | number: '1.2-2' }}</strong></div>
              <div class="grand"><span>Final Amount</span><strong>₹{{ generatedInvoice.grandTotal | number: '1.2-2' }}</strong></div>
            </div>
          </div>
          <div class="modal-footer no-print">
            <button type="button" class="btn btn-outline" (click)="generatedInvoice = null">New Bill</button>
            <button type="button" class="btn btn-primary" (click)="printInvoice()">🖨️ Print Invoice</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .pos-page { max-width: 1460px; margin: 0 auto; }
    .pos-grid {
      display: grid;
      grid-template-columns: 1.45fr 1fr;
      gap: 18px;
      align-items: start;
      @media (max-width: 1120px) {
        grid-template-columns: 1fr;
      }
    }
    .thumb { width: 38px; height: 38px; border-radius: 6px; object-fit: cover; border: 1px solid var(--border-color); background: #FFF; }
    .thumb-placeholder { font-size: 20px; }
    .muted-sub { font-size: 11px; color: var(--text-muted); }
    .qty-input {
      width: 64px;
      padding: 6px 8px;
      border: 1px solid var(--border-color);
      border-radius: 6px;
      background: var(--bg-surface);
      color: var(--text-main);
      font-family: inherit;
    }
    .pagination-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 12px;
      font-size: 13px;
      color: var(--text-muted);
      .page-btns { display: flex; align-items: center; gap: 8px; }
    }
    .cart-panel { position: sticky; top: 82px; }
    .cart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; h3 { margin: 0; } }
    .offers-box {
      padding: 10px;
      border-radius: 8px;
      background: var(--bg-surface-alt);
      border: 1px solid var(--border-color);
      margin-bottom: 12px;
      .offers-title { display: block; font-size: 11.5px; color: var(--text-muted); margin-bottom: 6px; font-weight: 600; }
      .offer-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    }
    .cart-items {
      max-height: 260px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 14px;
    }
    .cart-row {
      padding: 10px;
      border-radius: 8px;
      background: var(--bg-surface-alt);
      border: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cart-item-info {
      strong { display: block; font-size: 13px; color: var(--text-heading); }
      small { font-size: 11.5px; color: var(--text-muted); }
    }
    .cart-controls {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .qty-btn {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      border: 1px solid var(--border-color);
      background: var(--bg-surface);
      color: var(--text-heading);
      font-weight: 700;
      cursor: pointer;
    }
    .qty-val { min-width: 24px; text-align: center; font-weight: 600; }
    .line-total { margin-left: auto; font-weight: 700; color: var(--text-heading); }
    .remove-btn { background: none; border: none; color: var(--danger); cursor: pointer; font-weight: 700; padding: 4px 6px; }
    .empty-cart { text-align: center; padding: 26px 12px; color: var(--text-muted); border: 1px dashed var(--border-color); border-radius: 8px; margin-bottom: 14px; }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      @media (max-width: 520px) { grid-template-columns: 1fr; }
    }
    .payment-options { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .pay-pill {
      padding: 9px 8px;
      border-radius: 8px;
      border: 1px solid var(--border-color);
      background: var(--bg-surface-alt);
      color: var(--text-heading);
      font-family: inherit;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
      &.active {
        background: var(--light-blue);
        border-color: var(--primary-blue);
        color: var(--primary-blue);
      }
    }
    .qr-box {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 10px;
      border-radius: 8px;
      background: var(--bg-surface-alt);
      border: 1px solid var(--border-color);
      margin-bottom: 12px;
      strong { display: block; color: var(--text-heading); }
      small { color: var(--text-muted); font-size: 12px; }
    }
    .totals-box {
      padding: 12px;
      border-radius: 8px;
      background: var(--light-blue);
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 14px;
      div { display: flex; justify-content: space-between; font-size: 13.5px; }
      .disc-val { color: var(--success); }
      .grand-row { font-size: 17px; padding-top: 6px; border-top: 1px solid var(--border-color); color: var(--text-heading); }
    }
    .btn-checkout { width: 100%; padding: 12px; font-size: 15px; font-weight: 600; }
    .empty-cell { text-align: center; padding: 32px; color: var(--text-muted); }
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
export class BillingComponent implements OnInit, OnDestroy {
  products: any[] = [];
  filteredProducts: any[] = [];
  pagedProducts: any[] = [];
  categories: any[] = [];
  activeDiscounts: any[] = [];
  billDiscounts: any[] = [];
  qtyInputs: { [productId: string]: number } = {};
  cart: CartItem[] = [];

  searchTerm = '';
  selectedCategory = '';
  currentPage = 1;
  pageSize = 15;
  totalPages = 1;
  loadingCatalog = true;

  customerName = 'Walk-in Customer';
  customerMobile = '';
  paymentMethod: 'Cash' | 'UPI' | 'QR' = 'Cash';
  selectedDiscountId = '';
  upiMerchantId = 'inventorypro@icici';

  subTotal = 0;
  estimatedDiscount = 0;
  grandTotal = 0;

  clientRequestId = this.generateRequestId();
  submitting = false;
  feedback = '';
  feedbackError = false;
  generatedInvoice: any = null;

  private searchSubject = new Subject<string>();
  private sub?: Subscription;

  constructor(public apiService: ApiService) {}

  ngOnInit(): void {
    this.sub = this.searchSubject
      .pipe(debounceTime(180), distinctUntilChanged())
      .subscribe(term => {
        this.searchTerm = term;
        this.applyFilter();
      });

    this.loadInitialData();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  loadInitialData(): void {
    this.loadingCatalog = true;
    forkJoin({
      products: this.apiService.getStaffCatalog(),
      categories: this.apiService.getAllCategories(),
      discounts: this.apiService.getActiveDiscounts(),
      settings: this.apiService.getSettings()
    }).subscribe({
      next: (res) => {
        this.products = res.products || [];
        for (const p of this.products) {
          if (!this.qtyInputs[p.productId]) this.qtyInputs[p.productId] = 1;
        }
        this.categories = res.categories || [];
        this.activeDiscounts = res.discounts || [];
        this.billDiscounts = this.activeDiscounts.filter(d => d.discountScope === 'EntireBill');
        if (res.settings?.upiMerchantId) this.upiMerchantId = res.settings.upiMerchantId;
        this.applyFilter();
        this.loadingCatalog = false;
      },
      error: () => {
        this.loadingCatalog = false;
      }
    });
  }

  refreshCatalog(): void {
    this.loadingCatalog = true;
    this.apiService.getStaffCatalog().subscribe({
      next: (data) => {
        this.products = data || [];
        for (const p of this.products) {
          if (!this.qtyInputs[p.productId]) this.qtyInputs[p.productId] = 1;
        }
        this.applyFilter();
        this.loadingCatalog = false;
      },
      error: () => {
        this.loadingCatalog = false;
      }
    });
  }

  onSearchChange(term: string): void {
    this.searchTerm = term;
    this.searchSubject.next(term);
  }

  applyFilter(): void {
    const q = this.searchTerm.trim().toLowerCase();
    this.filteredProducts = this.products.filter(p => {
      const matchSearch = !q ||
        p.productName.toLowerCase().includes(q) ||
        p.productCode.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      const matchCat = !this.selectedCategory || p.categoryId === this.selectedCategory;
      return matchSearch && matchCat;
    });
    this.totalPages = Math.max(1, Math.ceil(this.filteredProducts.length / this.pageSize));
    this.setPage(1);
  }

  setPage(page: number): void {
    this.currentPage = Math.max(1, Math.min(page, this.totalPages));
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedProducts = this.filteredProducts.slice(start, start + this.pageSize);
  }

  addToCart(p: any): void {
    const requested = Math.max(1, Math.floor(this.qtyInputs[p.productId] || 1));
    const existing = this.cart.find(c => c.productId === p.productId);
    const totalWanted = (existing?.quantity || 0) + requested;

    if (totalWanted > p.currentStock) {
      this.showFeedback(`Insufficient stock for ${p.productName}. Available: ${p.currentStock}`, true);
      return;
    }

    if (existing) {
      existing.quantity = totalWanted;
    } else {
      this.cart.push({
        productId: p.productId,
        productCode: p.productCode,
        productName: p.productName,
        brand: p.brand,
        sizeOrWeight: p.sizeOrWeight,
        categoryId: p.categoryId,
        primaryImageUrl: p.primaryImageUrl,
        availableStock: p.currentStock,
        sellingPrice: p.sellingPrice,
        quantity: requested
      });
    }
    this.feedback = '';
    this.recomputeTotals();
  }

  changeCartQty(item: CartItem, delta: number): void {
    const next = item.quantity + delta;
    if (next <= 0) {
      this.removeFromCart(item.productId);
      return;
    }
    if (next > item.availableStock) {
      this.showFeedback(`Cannot exceed available stock (${item.availableStock}) for ${item.productName}.`, true);
      return;
    }
    item.quantity = next;
    this.recomputeTotals();
  }

  removeFromCart(productId: string): void {
    this.cart = this.cart.filter(c => c.productId !== productId);
    this.recomputeTotals();
  }

  clearCart(): void {
    this.cart = [];
    this.recomputeTotals();
  }

  recomputeTotals(): void {
    this.subTotal = this.cart.reduce((sum, item) => sum + item.quantity * item.sellingPrice, 0);

    let itemDiscount = 0;
    for (const item of this.cart) {
      const lineSub = item.quantity * item.sellingPrice;
      let best = 0;
      for (const d of this.activeDiscounts) {
        const match =
          (d.discountScope === 'SelectedProducts' && d.productIds?.includes(item.productId)) ||
          (d.discountScope === 'SelectedCategories' && d.categoryIds?.includes(item.categoryId));
        if (!match) continue;
        let cand = d.discountType === 'Percentage'
          ? lineSub * (d.discountValue / 100)
          : Math.min(lineSub, d.discountValue * item.quantity);
        if (d.maximumDiscount && cand > d.maximumDiscount) cand = d.maximumDiscount;
        if (cand > best) best = cand;
      }
      itemDiscount += best;
    }

    const afterItems = Math.max(0, this.subTotal - itemDiscount);
    let billDiscount = 0;

    const candidates = this.selectedDiscountId
      ? this.billDiscounts.filter(d => d.discountId === this.selectedDiscountId)
      : this.billDiscounts;

    for (const d of candidates) {
      if (d.minimumBillAmount && afterItems < d.minimumBillAmount) continue;
      let cand = d.discountType === 'Percentage'
        ? afterItems * (d.discountValue / 100)
        : Math.min(afterItems, d.discountValue);
      if (d.maximumDiscount && cand > d.maximumDiscount) cand = d.maximumDiscount;
      if (cand > billDiscount) billDiscount = cand;
    }

    this.estimatedDiscount = Math.min(this.subTotal, Math.round((itemDiscount + billDiscount) * 100) / 100);
    this.grandTotal = Math.max(0, this.subTotal - this.estimatedDiscount);
  }

  confirmPaymentAndGenerateBill(): void {
    if (!this.cart.length) return;
    if (!this.customerName.trim()) {
      this.showFeedback('Please enter customer name.', true);
      return;
    }

    this.submitting = true;
    this.feedback = '';

    const payload = {
      customerName: this.customerName.trim(),
      customerMobile: this.customerMobile.trim(),
      paymentMethod: this.paymentMethod,
      appliedDiscountId: this.selectedDiscountId || null,
      clientRequestId: this.clientRequestId,
      items: this.cart.map(c => ({
        productId: c.productId,
        productName: c.productName,
        sku: '',
        quantity: c.quantity,
        unitPrice: c.sellingPrice,
        discountAmount: 0,
        taxAmount: 0,
        lineTotal: c.quantity * c.sellingPrice,
        gstRate: 0
      }))
    };

    this.apiService.createSale(payload).subscribe({
      next: (res) => {
        this.submitting = false;
        if (res.success) {
          this.generatedInvoice = res.invoice;
          this.cart = [];
          this.recomputeTotals();
          this.customerName = 'Walk-in Customer';
          this.customerMobile = '';
          this.selectedDiscountId = '';
          this.clientRequestId = this.generateRequestId();
          this.showFeedback(res.message || 'Bill generated and stock updated!');
          this.refreshCatalog();
        } else {
          this.showFeedback(res.message || 'Billing failed.', true);
        }
      },
      error: (err) => {
        this.submitting = false;
        this.showFeedback(err.error?.message || 'Error processing billing.', true);
      }
    });
  }

  printInvoice(): void {
    window.print();
  }

  trackByProductId(_: number, item: any): string {
    return item.productId;
  }

  private generateRequestId(): string {
    return 'REQ-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8);
  }

  private showFeedback(msg: string, isError = false): void {
    this.feedback = msg;
    this.feedbackError = isError;
  }
}
