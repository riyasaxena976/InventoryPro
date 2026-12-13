import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import {
  CategoryStockSummary,
  DashboardStats,
  LowStockProduct,
  StockMovementItem,
  createSectionState,
  loadSection
} from '../../../core/models/dashboard.models';

@Component({
  selector: 'app-admin-stock-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="stock-reports">
      <div class="page-header">
        <div>
          <h1>Stock Reports &amp; Movement History</h1>
          <p class="subtitle">Live stock quantities, cost/retail valuation, category breakdown, alerts, and movement history</p>
        </div>
        <button class="btn btn-secondary btn-sm" type="button" (click)="loadAll()">↻ Refresh</button>
      </div>

      <!-- Summary KPI Cards -->
      <div *ngIf="statsState.loading" class="card text-center mb-3">
        <span class="spinner"></span> Loading stock summary...
      </div>

      <div *ngIf="statsState.error" class="alert alert-error section-alert">
        <span>{{ statsState.error }}</span>
        <button type="button" class="btn btn-sm btn-outline" (click)="loadStats()">Retry</button>
      </div>

      <div class="stats-row" *ngIf="!statsState.loading && !statsState.error && statsState.data as stats">
        <div class="mini-stat card">
          <span>Total Products</span>
          <strong>{{ stats.totalProducts | number }}</strong>
        </div>
        <div class="mini-stat card">
          <span>Total Stock Units</span>
          <strong>{{ stats.totalStock | number }}</strong>
        </div>
        <div class="mini-stat card">
          <span>Cost Valuation</span>
          <strong>₹{{ stats.inventoryCostValue | number: '1.2-2' }}</strong>
        </div>
        <div class="mini-stat card success">
          <span>Retail Valuation</span>
          <strong>₹{{ stats.inventoryRetailValue | number: '1.2-2' }}</strong>
        </div>
        <div class="mini-stat card warn">
          <span>Low Stock</span>
          <strong>{{ lowStockState.error ? stats.lowStockProducts : lowStockState.data.length }}</strong>
        </div>
        <div class="mini-stat card danger">
          <span>Out of Stock</span>
          <strong>{{ outOfStockState.error ? stats.outOfStockProducts : outOfStockState.data.length }}</strong>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs mt-3">
        <button type="button" class="tab-btn" [class.active]="activeTab === 'current'" (click)="activeTab = 'current'">
          Current Stock &amp; Valuation ({{ productsState.data.length }})
        </button>
        <button type="button" class="tab-btn" [class.active]="activeTab === 'category'" (click)="activeTab = 'category'">
          Category-Wise ({{ categoryState.data.length }})
        </button>
        <button type="button" class="tab-btn" [class.active]="activeTab === 'low'" (click)="activeTab = 'low'">
          Low Stock ({{ lowStockState.data.length }})
        </button>
        <button type="button" class="tab-btn" [class.active]="activeTab === 'out'" (click)="activeTab = 'out'">
          Out of Stock ({{ outOfStockState.data.length }})
        </button>
        <button type="button" class="tab-btn" [class.active]="activeTab === 'movements'" (click)="activeTab = 'movements'">
          Movement History ({{ movementsState.data.length }})
        </button>
      </div>

      <!-- Tab 1: Current Stock & Valuation -->
      <ng-container *ngIf="activeTab === 'current'">
        <div class="filter-bar">
          <input
            type="text"
            [(ngModel)]="stockSearch"
            placeholder="Search by Product ID, Name, SKU, or Brand..."
            class="search-grow"
          />
          <select [(ngModel)]="stockCategoryFilter">
            <option value="">All Categories</option>
            <option *ngFor="let c of categoryState.data" [value]="c.categoryName">{{ c.categoryName }}</option>
          </select>
          <select [(ngModel)]="stockStatusFilter">
            <option value="all">All Stock Statuses</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
          <button type="button" class="btn btn-outline btn-sm" (click)="resetStockFilters()">Reset</button>
        </div>

        <div *ngIf="productsState.loading" class="card text-center">
          <span class="spinner"></span> Loading current stock quantities...
        </div>

        <div *ngIf="productsState.error" class="alert alert-error section-alert">
          <span>{{ productsState.error }}</span>
          <button type="button" class="btn btn-sm btn-outline" (click)="loadProducts()">Retry</button>
        </div>

        <div class="table-responsive" *ngIf="!productsState.loading && !productsState.error">
          <table>
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Current Stock</th>
                <th>Min Level</th>
                <th>Unit Cost</th>
                <th>Selling Price</th>
                <th>Cost Valuation</th>
                <th>Retail Valuation</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of filteredProducts">
                <td><strong>{{ p.productCode }}</strong></td>
                <td>
                  <strong>{{ p.productName }}</strong>
                  <div class="sub">{{ p.sku }}</div>
                </td>
                <td>{{ p.categoryName || '-' }}</td>
                <td>{{ p.brand }}</td>
                <td><strong>{{ p.currentStock }}</strong> {{ p.unit }}</td>
                <td>{{ p.minimumStockLevel }}</td>
                <td>₹{{ p.purchasePrice | number: '1.2-2' }}</td>
                <td>₹{{ p.sellingPrice | number: '1.2-2' }}</td>
                <td>₹{{ (p.purchasePrice * p.currentStock) | number: '1.2-2' }}</td>
                <td><strong>₹{{ (p.sellingPrice * p.currentStock) | number: '1.2-2' }}</strong></td>
                <td>
                  <span class="badge"
                    [class.badge-success]="p.currentStock > p.minimumStockLevel"
                    [class.badge-warning]="p.currentStock > 0 && p.currentStock <= p.minimumStockLevel"
                    [class.badge-danger]="p.currentStock === 0">
                    {{ p.currentStock === 0 ? 'Out of Stock' : (p.currentStock <= p.minimumStockLevel ? 'Low Stock' : 'In Stock') }}
                  </span>
                </td>
              </tr>
              <tr *ngIf="filteredProducts.length === 0">
                <td colspan="11" class="empty-cell">No products match the selected stock filters.</td>
              </tr>
            </tbody>
            <tfoot *ngIf="filteredProducts.length > 0">
              <tr class="totals-row">
                <td colspan="4"><strong>Filtered Totals ({{ filteredProducts.length }} products)</strong></td>
                <td><strong>{{ filteredStockUnits | number }}</strong></td>
                <td colspan="3"></td>
                <td><strong>₹{{ filteredCostValuation | number: '1.2-2' }}</strong></td>
                <td><strong>₹{{ filteredRetailValuation | number: '1.2-2' }}</strong></td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </ng-container>

      <!-- Tab 2: Category-Wise Stock Report -->
      <ng-container *ngIf="activeTab === 'category'">
        <div class="filter-bar">
          <input
            type="text"
            [(ngModel)]="categorySearch"
            placeholder="Filter categories by name..."
            class="search-grow"
          />
        </div>

        <div *ngIf="categoryState.loading" class="card text-center">
          <span class="spinner"></span> Loading category-wise stock report...
        </div>

        <div *ngIf="categoryState.error" class="alert alert-error section-alert">
          <span>{{ categoryState.error }}</span>
          <button type="button" class="btn btn-sm btn-outline" (click)="loadCategories()">Retry</button>
        </div>

        <div class="table-responsive" *ngIf="!categoryState.loading && !categoryState.error">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Products</th>
                <th>Total Stock Units</th>
                <th>Cost Valuation</th>
                <th>Retail Valuation</th>
                <th>Potential Margin</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of filteredCategories">
                <td><strong>{{ c.categoryName }}</strong></td>
                <td>{{ c.productCount | number }}</td>
                <td><strong>{{ c.totalStock | number }}</strong></td>
                <td>₹{{ c.stockCostValue | number: '1.2-2' }}</td>
                <td><strong>₹{{ c.stockRetailValue | number: '1.2-2' }}</strong></td>
                <td style="color: var(--success); font-weight: 600;">
                  ₹{{ (c.stockRetailValue - c.stockCostValue) | number: '1.2-2' }}
                </td>
              </tr>
              <tr *ngIf="filteredCategories.length === 0">
                <td colspan="6" class="empty-cell">No category stock records found.</td>
              </tr>
            </tbody>
            <tfoot *ngIf="filteredCategories.length > 0">
              <tr class="totals-row">
                <td><strong>Total ({{ filteredCategories.length }} categories)</strong></td>
                <td><strong>{{ categoryTotalProducts | number }}</strong></td>
                <td><strong>{{ categoryTotalUnits | number }}</strong></td>
                <td><strong>₹{{ categoryTotalCost | number: '1.2-2' }}</strong></td>
                <td><strong>₹{{ categoryTotalRetail | number: '1.2-2' }}</strong></td>
                <td><strong>₹{{ (categoryTotalRetail - categoryTotalCost) | number: '1.2-2' }}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </ng-container>

      <!-- Tab 3: Low Stock Report -->
      <ng-container *ngIf="activeTab === 'low'">
        <div class="filter-bar">
          <input
            type="text"
            [(ngModel)]="alertSearch"
            placeholder="Search low-stock products by ID, Name, Category, or Brand..."
            class="search-grow"
          />
        </div>

        <div *ngIf="lowStockState.loading" class="card text-center">
          <span class="spinner"></span> Loading low-stock report...
        </div>

        <div *ngIf="lowStockState.error" class="alert alert-error section-alert">
          <span>{{ lowStockState.error }}</span>
          <button type="button" class="btn btn-sm btn-outline" (click)="loadLowStock()">Retry</button>
        </div>

        <div class="table-responsive" *ngIf="!lowStockState.loading && !lowStockState.error">
          <table>
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Available Stock</th>
                <th>Min Level</th>
                <th>Restock Deficit</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of filteredLowStock">
                <td><strong>{{ p.productCode }}</strong></td>
                <td>{{ p.productName }}</td>
                <td>{{ p.categoryName || '-' }}</td>
                <td>{{ p.brand }}</td>
                <td><span class="badge badge-warning">{{ p.currentStock }}</span></td>
                <td>{{ p.minimumStockLevel }}</td>
                <td><strong>{{ Math.max(0, p.minimumStockLevel - p.currentStock) }}</strong></td>
              </tr>
              <tr *ngIf="filteredLowStock.length === 0">
                <td colspan="7" class="empty-cell">No low stock products.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>

      <!-- Tab 4: Out of Stock Report -->
      <ng-container *ngIf="activeTab === 'out'">
        <div class="filter-bar">
          <input
            type="text"
            [(ngModel)]="alertSearch"
            placeholder="Search out-of-stock products by ID, Name, Category, or Brand..."
            class="search-grow"
          />
        </div>

        <div *ngIf="outOfStockState.loading" class="card text-center">
          <span class="spinner"></span> Loading out-of-stock report...
        </div>

        <div *ngIf="outOfStockState.error" class="alert alert-error section-alert">
          <span>{{ outOfStockState.error }}</span>
          <button type="button" class="btn btn-sm btn-outline" (click)="loadOutOfStock()">Retry</button>
        </div>

        <div class="table-responsive" *ngIf="!outOfStockState.loading && !outOfStockState.error">
          <table>
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Brand</th>
                <th>Min Level</th>
                <th>Available Stock</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of filteredOutOfStock">
                <td><strong>{{ p.productCode }}</strong></td>
                <td>{{ p.productName }}</td>
                <td>{{ p.categoryName || '-' }}</td>
                <td>{{ p.brand }}</td>
                <td>{{ p.minimumStockLevel }}</td>
                <td><span class="badge badge-danger">0 (Out of Stock)</span></td>
              </tr>
              <tr *ngIf="filteredOutOfStock.length === 0">
                <td colspan="6" class="empty-cell">No out of stock products.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>

      <!-- Tab 5: Stock Movement History (with Date & Type Filters) -->
      <ng-container *ngIf="activeTab === 'movements'">
        <div class="filter-bar">
          <input
            type="text"
            [(ngModel)]="movementSearch"
            placeholder="Search product, reason, reference, or user..."
            class="search-grow"
          />
          <select [(ngModel)]="movementTypeFilter" (ngModelChange)="loadMovements()">
            <option value="all">All Movement Types</option>
            <option value="In">Stock In</option>
            <option value="Out">Stock Out</option>
            <option value="Sale">Sale</option>
            <option value="Adjustment">Adjustment</option>
            <option value="Return">Return</option>
          </select>
          <input type="date" [(ngModel)]="fromDate" title="From Date" />
          <input type="date" [(ngModel)]="toDate" title="To Date" />
          <button type="button" class="btn btn-primary btn-sm" (click)="loadMovements()">Apply Dates</button>
          <button type="button" class="btn btn-outline btn-sm" (click)="resetMovementFilters()">Reset</button>
        </div>

        <div *ngIf="movementsState.loading" class="card text-center">
          <span class="spinner"></span> Loading stock movement history...
        </div>

        <div *ngIf="movementsState.error" class="alert alert-error section-alert">
          <span>{{ movementsState.error }}</span>
          <button type="button" class="btn btn-sm btn-outline" (click)="loadMovements()">Retry</button>
        </div>

        <div class="table-responsive" *ngIf="!movementsState.loading && !movementsState.error">
          <table>
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Product</th>
                <th>Type</th>
                <th>Prev</th>
                <th>Change</th>
                <th>New Stock</th>
                <th>Reason</th>
                <th>Updated By</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let m of filteredMovements">
                <td>{{ m.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td><strong>{{ m.productName }}</strong> ({{ m.productCode }})</td>
                <td><span class="badge badge-info">{{ m.transactionType }}</span></td>
                <td>{{ m.previousQuantity }}</td>
                <td>
                  <strong [style.color]="m.quantityChanged >= 0 ? 'var(--success)' : 'var(--danger)'">
                    {{ m.quantityChanged >= 0 ? '+' + m.quantityChanged : m.quantityChanged }}
                  </strong>
                </td>
                <td><strong>{{ m.newQuantity }}</strong></td>
                <td>{{ m.reason }}</td>
                <td>{{ m.updatedByName }}</td>
              </tr>
              <tr *ngIf="filteredMovements.length === 0">
                <td colspan="8" class="empty-cell">No stock movements match the selected filters.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .stock-reports { max-width: 1360px; margin: 0 auto; }
    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
      gap: 14px;
    }
    .mini-stat {
      display: flex;
      flex-direction: column;
      gap: 4px;
      span { font-size: 12.5px; color: var(--text-muted); }
      strong { font-size: 22px; color: var(--text-heading); }
      &.success strong { color: var(--success); }
      &.warn strong { color: var(--warning); }
      &.danger strong { color: var(--danger); }
    }
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;
      border-bottom: 2px solid var(--border-color);
    }
    .tab-btn {
      padding: 10px 16px;
      background: none;
      border: none;
      border-bottom: 3px solid transparent;
      cursor: pointer;
      color: var(--text-muted);
      font-family: inherit;
      font-weight: 600;
      &.active { color: var(--primary-blue); border-bottom-color: var(--primary-blue); }
    }
    .section-alert { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .sub { font-size: 11.5px; color: var(--text-muted); }
    .totals-row { background: var(--bg-surface-alt); }
    .empty-cell { text-align: center; padding: 32px; color: var(--text-muted); }
  `]
})
export class AdminStockReportsComponent implements OnInit {
  Math = Math;

  statsState = createSectionState<DashboardStats | null>(null);
  productsState = createSectionState<any[]>([]);
  categoryState = createSectionState<CategoryStockSummary[]>([]);
  lowStockState = createSectionState<LowStockProduct[]>([]);
  outOfStockState = createSectionState<LowStockProduct[]>([]);
  movementsState = createSectionState<StockMovementItem[]>([]);

  activeTab: 'current' | 'category' | 'low' | 'out' | 'movements' = 'current';

  stockSearch = '';
  stockCategoryFilter = '';
  stockStatusFilter = 'all';
  categorySearch = '';
  alertSearch = '';

  movementSearch = '';
  movementTypeFilter = 'all';
  fromDate = '';
  toDate = '';

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loadStats();
    this.loadProducts();
    this.loadCategories();
    this.loadLowStock();
    this.loadOutOfStock();
    this.loadMovements();
  }

  loadStats(): void {
    loadSection(
      this.apiService.getDashboardStats(),
      this.statsState,
      'Failed to load stock summary statistics.',
      null
    );
  }

  loadProducts(): void {
    loadSection(
      this.apiService.getAllProducts(false),
      this.productsState,
      'Failed to load current stock quantities.',
      []
    );
  }

  loadCategories(): void {
    loadSection(
      this.apiService.getCategoryStockSummary(),
      this.categoryState,
      'Failed to load category-wise stock report.',
      []
    );
  }

  loadLowStock(): void {
    loadSection(
      this.apiService.getDashboardLowStockProducts(),
      this.lowStockState,
      'Failed to load low-stock report.',
      []
    );
  }

  loadOutOfStock(): void {
    loadSection(
      this.apiService.getDashboardOutOfStockProducts(),
      this.outOfStockState,
      'Failed to load out-of-stock report.',
      []
    );
  }

  loadMovements(): void {
    loadSection(
      this.apiService.getStockMovements(undefined, 200, {
        fromDate: this.fromDate || undefined,
        toDate: this.toDate || undefined,
        transactionType: this.movementTypeFilter
      }),
      this.movementsState,
      'Failed to load stock movement history.',
      []
    );
  }

  resetStockFilters(): void {
    this.stockSearch = '';
    this.stockCategoryFilter = '';
    this.stockStatusFilter = 'all';
  }

  resetMovementFilters(): void {
    this.movementSearch = '';
    this.movementTypeFilter = 'all';
    this.fromDate = '';
    this.toDate = '';
    this.loadMovements();
  }

  get filteredProducts(): any[] {
    const q = this.stockSearch.trim().toLowerCase();
    return this.productsState.data.filter(p => {
      const matchSearch = !q ||
        (p.productCode || '').toLowerCase().includes(q) ||
        (p.productName || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q);
      const matchCategory = !this.stockCategoryFilter || p.categoryName === this.stockCategoryFilter;
      const matchStatus =
        this.stockStatusFilter === 'all' ||
        (this.stockStatusFilter === 'out' && p.currentStock === 0) ||
        (this.stockStatusFilter === 'low' && p.currentStock > 0 && p.currentStock <= p.minimumStockLevel) ||
        (this.stockStatusFilter === 'in' && p.currentStock > p.minimumStockLevel);
      return matchSearch && matchCategory && matchStatus;
    });
  }

  get filteredStockUnits(): number {
    return this.filteredProducts.reduce((sum, p) => sum + (p.currentStock || 0), 0);
  }

  get filteredCostValuation(): number {
    return this.filteredProducts.reduce((sum, p) => sum + ((p.purchasePrice || 0) * (p.currentStock || 0)), 0);
  }

  get filteredRetailValuation(): number {
    return this.filteredProducts.reduce((sum, p) => sum + ((p.sellingPrice || 0) * (p.currentStock || 0)), 0);
  }

  get filteredCategories(): CategoryStockSummary[] {
    const q = this.categorySearch.trim().toLowerCase();
    return this.categoryState.data.filter(c =>
      !q || (c.categoryName || '').toLowerCase().includes(q)
    );
  }

  get categoryTotalProducts(): number {
    return this.filteredCategories.reduce((sum, c) => sum + (c.productCount || 0), 0);
  }

  get categoryTotalUnits(): number {
    return this.filteredCategories.reduce((sum, c) => sum + (c.totalStock || 0), 0);
  }

  get categoryTotalCost(): number {
    return this.filteredCategories.reduce((sum, c) => sum + (c.stockCostValue || 0), 0);
  }

  get categoryTotalRetail(): number {
    return this.filteredCategories.reduce((sum, c) => sum + (c.stockRetailValue || 0), 0);
  }

  get filteredLowStock(): LowStockProduct[] {
    return this.filterAlertList(this.lowStockState.data);
  }

  get filteredOutOfStock(): LowStockProduct[] {
    return this.filterAlertList(this.outOfStockState.data);
  }

  get filteredMovements(): StockMovementItem[] {
    const q = this.movementSearch.trim().toLowerCase();
    return this.movementsState.data.filter(m =>
      !q ||
      (m.productName || '').toLowerCase().includes(q) ||
      (m.productCode || '').toLowerCase().includes(q) ||
      (m.reason || '').toLowerCase().includes(q) ||
      (m.referenceNumber || '').toLowerCase().includes(q) ||
      (m.updatedByName || '').toLowerCase().includes(q)
    );
  }

  private filterAlertList(items: LowStockProduct[]): LowStockProduct[] {
    const q = this.alertSearch.trim().toLowerCase();
    return items.filter(p =>
      !q ||
      (p.productCode || '').toLowerCase().includes(q) ||
      (p.productName || '').toLowerCase().includes(q) ||
      (p.brand || '').toLowerCase().includes(q) ||
      (p.categoryName || '').toLowerCase().includes(q)
    );
  }
}
