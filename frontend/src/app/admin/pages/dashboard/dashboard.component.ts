import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import {
  CategoryStockSummary,
  DashboardStats,
  LowStockProduct,
  RecentTransaction,
  SalesChartPoint,
  StockMovementItem,
  TopSellingProduct,
  createSectionState,
  loadSection
} from '../../../core/models/dashboard.models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p class="subtitle">Real-time revenue, sales reports, graphs, staff count, and stock alerts</p>
        </div>
        <div class="quick-links">
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadAll()">↻ Refresh</button>
          <a routerLink="/admin/stock-reports" class="btn btn-secondary btn-sm">Stock Reports</a>
          <a routerLink="/admin/staff-approvals" class="btn btn-primary btn-sm">
            Approvals ({{ (statsState.data?.pendingManagerApprovals || 0) + (statsState.data?.pendingStaffApprovals || 0) }})
          </a>
          <a routerLink="/admin/discounts" class="btn btn-secondary btn-sm">Manage Discounts</a>
        </div>
      </div>

      <!-- KPI Cards -->
      <div *ngIf="statsState.loading" class="card text-center mb-3">
        <span class="spinner"></span> Loading dashboard statistics...
      </div>

      <div *ngIf="statsState.error" class="alert alert-error section-alert">
        <span>{{ statsState.error }}</span>
        <button type="button" class="btn btn-sm btn-outline" (click)="loadStats()">Retry</button>
      </div>

      <div class="stats-grid" *ngIf="!statsState.loading && !statsState.error && statsState.data as stats">
        <div class="stat-card">
          <div class="stat-icon">💰</div>
          <div class="stat-content">
            <h3>Total Revenue</h3>
            <p class="stat-value">₹{{ stats.totalSales | number: '1.2-2' }}</p>
            <small>Today: ₹{{ stats.todayRevenue | number: '1.2-2' }} • Month: ₹{{ stats.monthlyRevenue | number: '1.2-2' }}</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📈</div>
          <div class="stat-content">
            <h3>Gross Profit</h3>
            <p class="stat-value profit">₹{{ stats.grossProfit | number: '1.2-2' }}</p>
            <small>{{ stats.totalBills }} completed bills • Est. Net: ₹{{ stats.estimatedProfit | number: '1.2-2' }}</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <h3>Total Staff</h3>
            <p class="stat-value">{{ stats.totalStaff }}</p>
            <small>{{ stats.totalManagers }} Managers • {{ stats.totalBillingStaff }} Billing Staff</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📦</div>
          <div class="stat-content">
            <h3>Total Products</h3>
            <p class="stat-value">{{ stats.totalProducts }}</p>
            <small>{{ stats.totalCategories }} Categories • {{ stats.totalStock | number }} Units</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">🏦</div>
          <div class="stat-content">
            <h3>Stock Valuation</h3>
            <p class="stat-value">₹{{ stats.inventoryRetailValue | number: '1.2-2' }}</p>
            <small>Cost Value: ₹{{ stats.inventoryCostValue | number: '1.2-2' }}</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">⚠️</div>
          <div class="stat-content">
            <h3>Low Stock Products</h3>
            <p class="stat-value warn">{{ stats.lowStockProducts }}</p>
            <small>At or below minimum stock level</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">❌</div>
          <div class="stat-content">
            <h3>Out of Stock Products</h3>
            <p class="stat-value danger">{{ stats.outOfStockProducts }}</p>
            <small>Zero quantity remaining</small>
          </div>
        </div>
      </div>

      <!-- Sales Chart & Category Valuation -->
      <div class="dashboard-grid mt-3">
        <div class="card">
          <div class="card-head">
            <h3>Sales &amp; Profit Graph</h3>
            <div class="head-actions">
              <select class="compact-select" [(ngModel)]="chartMonths" (ngModelChange)="loadSalesChart()">
                <option [ngValue]="6">Last 6 Months</option>
                <option [ngValue]="12">Last 12 Months</option>
              </select>
            </div>
          </div>

          <div *ngIf="chartState.loading" class="section-loading">
            <span class="spinner"></span> Loading sales chart...
          </div>

          <div *ngIf="chartState.error" class="alert alert-error section-alert">
            <span>{{ chartState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadSalesChart()">Retry</button>
          </div>

          <ng-container *ngIf="!chartState.loading && !chartState.error">
            <div class="bar-chart" *ngIf="chartState.data.length; else noChart"
              [style.gridTemplateColumns]="'repeat(' + chartState.data.length + ', minmax(40px, 1fr))'">
              <div class="bar-col" *ngFor="let item of chartState.data">
                <div class="bars-pair">
                  <div class="bar sales-bar" [style.height.%]="getBarPercent(item.sales)"
                    [title]="item.period + ' Revenue: ₹' + (item.sales | number:'1.2-2') + ' | Purchases: ₹' + (item.purchase | number:'1.2-2')"></div>
                  <div class="bar profit-bar" [style.height.%]="getBarPercent(item.profit)"
                    [title]="item.period + ' Profit: ₹' + (item.profit | number:'1.2-2')"></div>
                </div>
                <span class="bar-label">{{ item.period }}</span>
                <span class="bar-val">₹{{ item.sales | number: '1.0-0' }}</span>
              </div>
            </div>
            <div class="chart-legend" *ngIf="chartState.data.length">
              <span><i class="dot sales"></i> Revenue</span>
              <span><i class="dot profit"></i> Profit</span>
            </div>
            <ng-template #noChart>
              <p class="muted-empty">No sales chart data available.</p>
            </ng-template>
          </ng-container>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Category-Wise Stock Summary</h3>
            <a routerLink="/admin/stock-reports" class="link-sm">Full Stock Report →</a>
          </div>

          <div *ngIf="categoryState.loading" class="section-loading">
            <span class="spinner"></span> Loading category stock summary...
          </div>

          <div *ngIf="categoryState.error" class="alert alert-error section-alert">
            <span>{{ categoryState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadCategorySummary()">Retry</button>
          </div>

          <ng-container *ngIf="!categoryState.loading && !categoryState.error">
            <div class="cat-chart" *ngIf="categoryState.data.length; else noCats">
              <div class="cat-bar-row" *ngFor="let c of categoryState.data">
                <div class="cat-bar-head">
                  <strong>{{ c.categoryName }} <small>({{ c.productCount }} items)</small></strong>
                  <span>₹{{ c.stockRetailValue | number: '1.0-0' }} ({{ c.totalStock | number }} units)</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" [style.width.%]="getCatPercent(c.stockRetailValue)"></div>
                </div>
              </div>
            </div>
            <ng-template #noCats>
              <p class="muted-empty">No active categories found.</p>
            </ng-template>
          </ng-container>
        </div>
      </div>

      <!-- Top-Selling Products & Recent Transactions -->
      <div class="dashboard-grid mt-3">
        <div class="card">
          <div class="card-head">
            <h3>Top-Selling Products</h3>
            <a routerLink="/admin/products" class="link-sm">All Products →</a>
          </div>

          <div *ngIf="topProductsState.loading" class="section-loading">
            <span class="spinner"></span> Loading top-selling products...
          </div>

          <div *ngIf="topProductsState.error" class="alert alert-error section-alert">
            <span>{{ topProductsState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadTopSellingProducts()">Retry</button>
          </div>

          <ng-container *ngIf="!topProductsState.loading && !topProductsState.error">
            <div class="table-responsive" *ngIf="topProductsState.data.length; else noTop">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Product</th>
                    <th>Brand</th>
                    <th>Sold</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of topProductsState.data">
                    <td><strong>{{ p.productCode }}</strong></td>
                    <td>{{ p.productName }}</td>
                    <td>{{ p.brand }}</td>
                    <td><span class="badge badge-info">{{ p.totalSold }}</span></td>
                    <td><strong>₹{{ p.revenue | number: '1.2-2' }}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noTop>
              <p class="muted-empty">No product sales recorded yet.</p>
            </ng-template>
          </ng-container>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Recent Transactions</h3>
            <a routerLink="/admin/billing-history" class="link-sm">Billing History →</a>
          </div>

          <div *ngIf="recentTxState.loading" class="section-loading">
            <span class="spinner"></span> Loading recent transactions...
          </div>

          <div *ngIf="recentTxState.error" class="alert alert-error section-alert">
            <span>{{ recentTxState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadRecentTransactions()">Retry</button>
          </div>

          <ng-container *ngIf="!recentTxState.loading && !recentTxState.error">
            <div class="table-responsive" *ngIf="recentTxState.data.length; else noTx">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Details</th>
                    <th>Date</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let t of recentTxState.data">
                    <td>
                      <span class="badge" [class.badge-success]="t.transactionType === 'Sale'" [class.badge-danger]="t.transactionType !== 'Sale'">
                        {{ t.transactionType }}
                      </span>
                    </td>
                    <td>{{ t.description }}</td>
                    <td>{{ t.transactionDate | date: 'dd/MM/yyyy hh:mm a' }}</td>
                    <td><strong>₹{{ t.amount | number: '1.2-2' }}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noTx>
              <p class="muted-empty">No recent transactions recorded.</p>
            </ng-template>
          </ng-container>
        </div>
      </div>

      <!-- Sales Reports Section -->
      <div class="card mt-3">
        <div class="card-head">
          <h3>Sales Reports</h3>
          <a routerLink="/admin/billing-history" class="link-sm">Full Billing History →</a>
        </div>

        <div *ngIf="salesReportsState.loading" class="section-loading">
          <span class="spinner"></span> Loading sales reports...
        </div>

        <div *ngIf="salesReportsState.error" class="alert alert-error section-alert">
          <span>{{ salesReportsState.error }}</span>
          <button type="button" class="btn btn-sm btn-outline" (click)="loadSalesReports()">Retry</button>
        </div>

        <ng-container *ngIf="!salesReportsState.loading && !salesReportsState.error">
          <div class="table-responsive" *ngIf="salesReportsState.data.length; else noSales">
            <table>
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Date &amp; Time</th>
                  <th>Customer</th>
                  <th>Staff</th>
                  <th>Payment</th>
                  <th>Subtotal</th>
                  <th>Discount</th>
                  <th>Revenue</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let s of salesReportsState.data.slice(0, 10)">
                  <td><strong>{{ s.invoiceNumber }}</strong></td>
                  <td>{{ s.saleDate | date: 'dd/MM/yyyy hh:mm a' }}</td>
                  <td>{{ s.customerName }}</td>
                  <td>{{ s.staffName }}</td>
                  <td><span class="badge badge-info">{{ s.paymentMethod }}</span></td>
                  <td>₹{{ s.subTotal | number: '1.2-2' }}</td>
                  <td>-₹{{ s.discountAmount | number: '1.2-2' }}</td>
                  <td><strong>₹{{ s.grandTotal | number: '1.2-2' }}</strong></td>
                  <td><span class="badge" [ngClass]="'badge-' + (s.saleStatus || 'completed').toLowerCase()">{{ s.saleStatus }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #noSales>
            <p class="muted-empty">No sales transactions recorded yet.</p>
          </ng-template>
        </ng-container>
      </div>

      <!-- Dedicated Low Stock & Out of Stock Sections -->
      <div class="dashboard-grid mt-3">
        <div class="card">
          <div class="card-head">
            <h3>Low Stock Products ({{ lowStockState.data.length }})</h3>
            <a routerLink="/admin/stock-reports" class="link-sm">Stock Reports →</a>
          </div>

          <div *ngIf="lowStockState.loading" class="section-loading">
            <span class="spinner"></span> Loading low-stock products...
          </div>

          <div *ngIf="lowStockState.error" class="alert alert-error section-alert">
            <span>{{ lowStockState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadLowStock()">Retry</button>
          </div>

          <ng-container *ngIf="!lowStockState.loading && !lowStockState.error">
            <div class="table-responsive" *ngIf="lowStockState.data.length; else noLow">
              <table>
                <thead>
                  <tr>
                    <th>Product ID</th>
                    <th>Product Name</th>
                    <th>Brand</th>
                    <th>Stock</th>
                    <th>Min Level</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of lowStockState.data">
                    <td><strong>{{ p.productCode }}</strong></td>
                    <td>{{ p.productName }}</td>
                    <td>{{ p.brand }}</td>
                    <td><span class="badge badge-warning">{{ p.currentStock }}</span></td>
                    <td>{{ p.minimumStockLevel }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noLow>
              <p class="muted-empty">No low stock products.</p>
            </ng-template>
          </ng-container>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Out of Stock Products ({{ outOfStockState.data.length }})</h3>
            <a routerLink="/admin/stock-reports" class="link-sm">Stock Reports →</a>
          </div>

          <div *ngIf="outOfStockState.loading" class="section-loading">
            <span class="spinner"></span> Loading out-of-stock products...
          </div>

          <div *ngIf="outOfStockState.error" class="alert alert-error section-alert">
            <span>{{ outOfStockState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadOutOfStock()">Retry</button>
          </div>

          <ng-container *ngIf="!outOfStockState.loading && !outOfStockState.error">
            <div class="table-responsive" *ngIf="outOfStockState.data.length; else noOut">
              <table>
                <thead>
                  <tr>
                    <th>Product ID</th>
                    <th>Product Name</th>
                    <th>Brand</th>
                    <th>Available Stock</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of outOfStockState.data">
                    <td><strong>{{ p.productCode }}</strong></td>
                    <td>{{ p.productName }}</td>
                    <td>{{ p.brand }}</td>
                    <td><span class="badge badge-danger">0 (Out of Stock)</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ng-template #noOut>
              <p class="muted-empty">No out of stock products.</p>
            </ng-template>
          </ng-container>
        </div>
      </div>

      <!-- Stock Report Integration: Recent Stock Movements -->
      <div class="card mt-3">
        <div class="card-head">
          <h3>Recent Stock Movements (Stock Report Summary)</h3>
          <a routerLink="/admin/stock-reports" class="link-sm">Open Stock Reports →</a>
        </div>

        <div *ngIf="movementsState.loading" class="section-loading">
          <span class="spinner"></span> Loading stock movements...
        </div>

        <div *ngIf="movementsState.error" class="alert alert-error section-alert">
          <span>{{ movementsState.error }}</span>
          <button type="button" class="btn btn-sm btn-outline" (click)="loadStockMovements()">Retry</button>
        </div>

        <ng-container *ngIf="!movementsState.loading && !movementsState.error">
          <div class="table-responsive" *ngIf="movementsState.data.length; else noMoves">
            <table>
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>New Stock</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let m of movementsState.data">
                  <td>{{ m.createdAt | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td><strong>{{ m.productName }}</strong> ({{ m.productCode }})</td>
                  <td><span class="badge badge-info">{{ m.transactionType }}</span></td>
                  <td>
                    <strong [style.color]="m.quantityChanged >= 0 ? 'var(--success)' : 'var(--danger)'">
                      {{ m.quantityChanged >= 0 ? '+' + m.quantityChanged : m.quantityChanged }}
                    </strong>
                  </td>
                  <td><strong>{{ m.newQuantity }}</strong></td>
                  <td>{{ m.reason }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #noMoves>
            <p class="muted-empty">No stock movements recorded yet.</p>
          </ng-template>
        </ng-container>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { max-width: 1400px; margin: 0 auto; }
    .quick-links { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
    }
    .stat-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 18px;
      display: flex;
      align-items: center;
      gap: 14px;
      box-shadow: var(--shadow-sm);
      .stat-icon { font-size: 30px; }
      .stat-content {
        min-width: 0;
        h3 { font-size: 13px; color: var(--text-muted); margin: 0 0 4px; }
        .stat-value { font-size: 22px; font-weight: 700; color: var(--text-heading); margin: 0; }
        .stat-value.profit { color: var(--success); }
        .stat-value.warn { color: var(--warning); }
        .stat-value.danger { color: var(--danger); }
        small { font-size: 11.5px; color: var(--text-muted); }
      }
    }
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 18px;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
      h3 { margin: 0; }
    }
    .compact-select {
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid var(--border-color);
      background: var(--bg-surface);
      color: var(--text-main);
      font-size: 12px;
      font-family: inherit;
    }
    .link-sm { color: var(--primary-blue); font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap; }
    .section-loading { display: flex; align-items: center; gap: 10px; padding: 20px; color: var(--text-muted); font-size: 13px; }
    .section-alert { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .bar-chart {
      display: grid;
      gap: 10px;
      height: 190px;
      align-items: end;
      padding: 12px 4px 0;
      border-bottom: 1px solid var(--border-color);
      overflow-x: auto;
    }
    .bar-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
      justify-content: flex-end;
    }
    .bars-pair {
      display: flex;
      gap: 4px;
      align-items: flex-end;
      height: 130px;
      width: 100%;
      justify-content: center;
    }
    .bar {
      width: 14px;
      min-height: 4px;
      border-radius: 4px 4px 0 0;
      transition: height 0.3s ease;
    }
    .sales-bar { background: var(--primary-blue); }
    .profit-bar { background: var(--success); }
    .bar-label { font-size: 11px; color: var(--text-muted); margin-top: 6px; white-space: nowrap; }
    .bar-val { font-size: 10.5px; color: var(--text-heading); font-weight: 600; }
    .chart-legend {
      display: flex;
      gap: 16px;
      margin-top: 10px;
      font-size: 12px;
      color: var(--text-muted);
      .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 4px; }
      .dot.sales { background: var(--primary-blue); }
      .dot.profit { background: var(--success); }
    }
    .cat-chart { display: flex; flex-direction: column; gap: 10px; max-height: 250px; overflow-y: auto; }
    .cat-bar-head {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 12.5px;
      margin-bottom: 4px;
      strong { color: var(--text-heading); small { color: var(--text-muted); font-weight: 400; } }
      span { color: var(--text-muted); white-space: nowrap; }
    }
    .progress-track {
      height: 8px;
      border-radius: 999px;
      background: var(--bg-surface-alt);
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--navy-800), var(--primary-blue));
    }
    .muted-empty { text-align: center; padding: 24px; color: var(--text-muted); }
  `]
})
export class DashboardComponent implements OnInit {
  statsState = createSectionState<DashboardStats | null>(null);
  chartState = createSectionState<SalesChartPoint[]>([]);
  categoryState = createSectionState<CategoryStockSummary[]>([]);
  topProductsState = createSectionState<TopSellingProduct[]>([]);
  recentTxState = createSectionState<RecentTransaction[]>([]);
  salesReportsState = createSectionState<any[]>([]);
  lowStockState = createSectionState<LowStockProduct[]>([]);
  outOfStockState = createSectionState<LowStockProduct[]>([]);
  movementsState = createSectionState<StockMovementItem[]>([]);

  chartMonths = 6;
  maxChartValue = 1;
  maxCatValue = 1;

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loadStats();
    this.loadSalesChart();
    this.loadCategorySummary();
    this.loadTopSellingProducts();
    this.loadRecentTransactions();
    this.loadSalesReports();
    this.loadLowStock();
    this.loadOutOfStock();
    this.loadStockMovements();
  }

  loadStats(): void {
    loadSection(
      this.apiService.getDashboardStats(),
      this.statsState,
      'Failed to load dashboard statistics.',
      null
    );
  }

  loadSalesChart(): void {
    loadSection(
      this.apiService.getSalesChartData(this.chartMonths),
      this.chartState,
      'Failed to load sales chart data.',
      [],
      (rows) => {
        this.maxChartValue = Math.max(1, ...rows.map(x => Math.max(x.sales || 0, x.profit || 0)));
      }
    );
  }

  loadCategorySummary(): void {
    loadSection(
      this.apiService.getCategoryStockSummary(),
      this.categoryState,
      'Failed to load category stock summary.',
      [],
      (rows) => {
        this.maxCatValue = Math.max(1, ...rows.map(c => c.stockRetailValue || 0));
      }
    );
  }

  loadTopSellingProducts(): void {
    loadSection(
      this.apiService.getTopSellingProducts(5),
      this.topProductsState,
      'Failed to load top-selling products.',
      []
    );
  }

  loadRecentTransactions(): void {
    loadSection(
      this.apiService.getRecentTransactions(10),
      this.recentTxState,
      'Failed to load recent transactions.',
      []
    );
  }

  loadSalesReports(): void {
    loadSection(
      this.apiService.getSalesHistory(25),
      this.salesReportsState,
      'Failed to load sales reports.',
      []
    );
  }

  loadLowStock(): void {
    loadSection(
      this.apiService.getDashboardLowStockProducts(),
      this.lowStockState,
      'Failed to load low-stock products.',
      []
    );
  }

  loadOutOfStock(): void {
    loadSection(
      this.apiService.getDashboardOutOfStockProducts(),
      this.outOfStockState,
      'Failed to load out-of-stock products.',
      []
    );
  }

  loadStockMovements(): void {
    loadSection(
      this.apiService.getStockMovements(undefined, 8),
      this.movementsState,
      'Failed to load recent stock movements.',
      []
    );
  }

  getBarPercent(val: number): number {
    if (!val || this.maxChartValue <= 0) return 4;
    return Math.max(6, Math.round((val / this.maxChartValue) * 100));
  }

  getCatPercent(val: number): number {
    if (!val || this.maxCatValue <= 0) return 2;
    return Math.max(4, Math.round((val / this.maxCatValue) * 100));
  }
}
