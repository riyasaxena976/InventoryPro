import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-products">
      <div class="page-header">
        <div>
          <h1>Product Management &amp; Financials</h1>
          <p class="subtitle">Search and filter database inventory with full financial metrics</p>
        </div>
        <div class="summary-chip">{{ products.length }} matching products</div>
      </div>

      <div class="filter-bar">
        <input
          type="text"
          [ngModel]="searchTerm"
          (ngModelChange)="onSearchChange($event)"
          placeholder="Search by Product Name, Product ID, SKU, or Brand..."
          class="search-grow"
        />
        <select [(ngModel)]="stockFilter" (ngModelChange)="loadProducts()">
          <option value="all">All Products</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
        <select [(ngModel)]="selectedCategory" (ngModelChange)="loadProducts()">
          <option value="">All Categories</option>
          <option *ngFor="let c of categories" [value]="c.categoryId">{{ c.categoryName }}</option>
        </select>
      </div>

      <div class="table-responsive" *ngIf="!loading">
        <table>
          <thead>
            <tr>
              <th>Product ID</th>
              <th>Product Name</th>
              <th>Brand</th>
              <th>Category</th>
              <th>Purchase Price</th>
              <th>MRP</th>
              <th>Selling Price</th>
              <th>Stock Qty</th>
              <th>Profit Margin</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of pagedProducts; trackBy: trackById">
              <td><strong>{{ p.productCode }}</strong></td>
              <td>
                <div class="prod-cell">
                  <img *ngIf="p.primaryImageUrl" [src]="apiService.resolveImageUrl(p.primaryImageUrl)" alt="" class="thumb" />
                  <div>
                    <strong>{{ p.productName }}</strong>
                    <div class="sub">{{ p.sizeOrWeight }} • {{ p.sku }}</div>
                  </div>
                </div>
              </td>
              <td>{{ p.brand }}</td>
              <td>{{ p.categoryName }}</td>
              <td>₹{{ p.purchasePrice | number: '1.2-2' }}</td>
              <td>₹{{ p.mrp | number: '1.2-2' }}</td>
              <td><strong>₹{{ p.sellingPrice | number: '1.2-2' }}</strong></td>
              <td>
                <span class="badge"
                  [class.badge-success]="p.currentStock > p.minimumStockLevel"
                  [class.badge-warning]="p.currentStock > 0 && p.currentStock <= p.minimumStockLevel"
                  [class.badge-danger]="p.currentStock === 0">
                  {{ p.currentStock }}
                </span>
              </td>
              <td>
                <span class="profit-text">+₹{{ p.profitMargin | number: '1.2-2' }}</span>
                <small class="sub">({{ p.profitMarginPercent }}%)</small>
              </td>
            </tr>
            <tr *ngIf="pagedProducts.length === 0">
              <td colspan="9" class="empty-cell">No matching products found in database.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination-bar" *ngIf="products.length > pageSize">
        <span>Showing {{ (currentPage - 1) * pageSize + 1 }}–{{ Math.min(currentPage * pageSize, products.length) }} of {{ products.length }}</span>
        <div class="page-btns">
          <button type="button" class="btn btn-sm btn-outline" [disabled]="currentPage === 1" (click)="setPage(currentPage - 1)">← Prev</button>
          <span class="page-num">Page {{ currentPage }} of {{ totalPages }}</span>
          <button type="button" class="btn btn-sm btn-outline" [disabled]="currentPage >= totalPages" (click)="setPage(currentPage + 1)">Next →</button>
        </div>
      </div>

      <div class="card text-center" *ngIf="loading">
        <span class="spinner"></span> Loading products from database...
      </div>
    </div>
  `,
  styles: [`
    .admin-products { max-width: 1400px; margin: 0 auto; }
    .summary-chip {
      padding: 8px 14px;
      border-radius: 999px;
      background: var(--light-blue);
      color: var(--primary-blue);
      font-weight: 600;
      font-size: 13px;
    }
    .prod-cell { display: flex; align-items: center; gap: 10px; }
    .thumb { width: 38px; height: 38px; border-radius: 8px; object-fit: cover; border: 1px solid var(--border-color); flex-shrink: 0; background: #FFF; }
    .sub { font-size: 11.5px; color: var(--text-muted); display: block; }
    .profit-text { font-weight: 600; color: var(--success); }
    .empty-cell { text-align: center; padding: 36px; color: var(--text-muted); }
    .pagination-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 14px;
      font-size: 13px;
      color: var(--text-muted);
      .page-btns { display: flex; align-items: center; gap: 10px; }
      .page-num { font-weight: 600; color: var(--text-heading); }
    }
  `]
})
export class AdminProductsComponent implements OnInit, OnDestroy {
  Math = Math;
  products: any[] = [];
  pagedProducts: any[] = [];
  categories: any[] = [];
  searchTerm = '';
  selectedCategory = '';
  stockFilter = 'all';
  currentPage = 1;
  pageSize = 25;
  totalPages = 1;
  loading = true;

  private searchSubject = new Subject<string>();
  private sub?: Subscription;

  constructor(public apiService: ApiService) {}

  ngOnInit(): void {
    this.sub = this.searchSubject
      .pipe(debounceTime(250), distinctUntilChanged())
      .subscribe(term => {
        this.searchTerm = term;
        this.loadProducts();
      });

    this.apiService.getAllCategories().subscribe(cats => this.categories = cats || []);
    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  onSearchChange(term: string): void {
    this.searchTerm = term;
    this.searchSubject.next(term);
  }

  loadProducts(): void {
    this.loading = true;
    this.apiService.getAllProducts(false, {
      search: this.searchTerm,
      categoryId: this.selectedCategory,
      stockStatus: this.stockFilter
    }).subscribe({
      next: (data) => {
        this.products = data || [];
        this.totalPages = Math.max(1, Math.ceil(this.products.length / this.pageSize));
        this.setPage(1);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  setPage(page: number): void {
    this.currentPage = Math.max(1, Math.min(page, this.totalPages));
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedProducts = this.products.slice(start, start + this.pageSize);
  }

  trackById(_: number, item: any): string {
    return item.productId;
  }
}
