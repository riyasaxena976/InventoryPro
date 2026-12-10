import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p class="subtitle">Real-time revenue, sales reports, graphs, staff count, and stock alerts</p>
        </div>
        <div class="quick-links">
          <a routerLink="/admin/staff-approvals" class="btn btn-primary btn-sm">
            Approvals ({{ (stats?.pendingManagerApprovals || 0) + (stats?.pendingStaffApprovals || 0) }})
          </a>
          <a routerLink="/admin/discounts" class="btn btn-secondary btn-sm">Manage Discounts</a>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="stats-grid" *ngIf="stats">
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
            <small>{{ stats.totalBills }} completed bills</small>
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
            <small>{{ stats.totalCategories }} Categories • {{ stats.totalStock }} Units</small>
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

      <!-- Sales Graphs and Charts -->
      <div class="dashboard-grid mt-3" *ngIf="stats">
        <div class="card">
          <div class="card-head">
            <h3>Sales &amp; Profit Graph</h3>
            <span class="badge badge-info">Last 6 Months</span>
          </div>
          <div class="bar-chart" *ngIf="salesChart.length">
            <div class="bar-col" *ngFor="let item of salesChart">
              <div class="bars-pair">
                <div class="bar sales-bar" [style.height.%]="getBarPercent(item.sales)" [title]="'Revenue: ₹' + item.sales"></div>
                <div class="bar profit-bar" [style.height.%]="getBarPercent(item.profit)" [title]="'Profit: ₹' + item.profit"></div>
              </div>
              <span class="bar-label">{{ item.period }}</span>
              <span class="bar-val">₹{{ item.sales | number: '1.0-0' }}</span>
            </div>
          </div>
          <div class="chart-legend">
            <span><i class="dot sales"></i> Revenue</span>
            <span><i class="dot profit"></i> Profit</span>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Inventory Valuation by Category</h3>
            <span class="badge badge-info">{{ categorySummary.length }} Categories</span>
          </div>
          <div class="cat-chart" *ngIf="categorySummary.length">
            <div class="cat-bar-row" *ngFor="let c of categorySummary">
              <div class="cat-bar-head">
                <strong>{{ c.categoryName }}</strong>
                <span>₹{{ c.stockRetailValue | number: '1.0-0' }} ({{ c.totalStock }} units)</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" [style.width.%]="getCatPercent(c.stockRetailValue)"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sales Reports Section -->
      <div class="card mt-3" *ngIf="stats">
        <div class="card-head">
          <h3>Sales Reports</h3>
          <a routerLink="/admin/billing-history" class="link-sm">Full Billing History →</a>
        </div>
        <div class="table-responsive" *ngIf="salesReports.length; else noSales">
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
              <tr *ngFor="let s of salesReports.slice(0, 10)">
                <td><strong>{{ s.invoiceNumber }}</strong></td>
                <td>{{ s.saleDate | date: 'dd/MM/yyyy hh:mm a' }}</td>
                <td>{{ s.customerName }}</td>
                <td>{{ s.staffName }}</td>
                <td><span class="badge badge-info">{{ s.paymentMethod }}</span></td>
                <td>₹{{ s.subTotal | number: '1.2-2' }}</td>
                <td>-₹{{ s.discountAmount | number: '1.2-2' }}</td>
                <td><strong>₹{{ s.grandTotal | number: '1.2-2' }}</strong></td>
                <td><span class="badge" [ngClass]="'badge-' + s.saleStatus.toLowerCase()">{{ s.saleStatus }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noSales>
          <p class="muted-empty">No sales transactions recorded yet.</p>
        </ng-template>
      </div>

      <!-- Dedicated Low Stock & Out of Stock Sections -->
      <div class="dashboard-grid mt-3" *ngIf="stats">
        <div class="card">
          <div class="card-head">
            <h3>Low Stock Products ({{ lowStock.length }})</h3>
            <a routerLink="/admin/products" class="link-sm">View Products →</a>
          </div>
          <div class="table-responsive" *ngIf="lowStock.length; else noLow">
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
                <tr *ngFor="let p of lowStock">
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
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Out of Stock Products ({{ outOfStock.length }})</h3>
            <a routerLink="/admin/stock-reports" class="link-sm">Stock Reports →</a>
          </div>
          <div class="table-responsive" *ngIf="outOfStock.length; else noOut">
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
                <tr *ngFor="let p of outOfStock">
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
        </div>
      </div>

      <div class="card text-center" *ngIf="loading">
        <span class="spinner"></span> Loading Admin dashboard...
      </div>
    </div>
  `,
  styles: [`
    .dashboard { max-width: 1400px; margin: 0 auto; }
    .quick-links { display: flex; gap: 10px; flex-wrap: wrap; }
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
      margin-bottom: 14px;
      h3 { margin: 0; }
    }
    .link-sm { color: var(--primary-blue); font-size: 13px; font-weight: 600; text-decoration: none; }
    .bar-chart {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 10px;
      height: 190px;
      align-items: end;
      padding: 12px 4px 0;
      border-bottom: 1px solid var(--border-color);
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
    .bar-label { font-size: 11px; color: var(--text-muted); margin-top: 6px; }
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
    .cat-chart { display: flex; flex-direction: column; gap: 10px; max-height: 230px; overflow-y: auto; }
    .cat-bar-head {
      display: flex;
      justify-content: space-between;
      font-size: 12.5px;
      margin-bottom: 4px;
      strong { color: var(--text-heading); }
      span { color: var(--text-muted); }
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
  stats: any;
  salesChart: any[] = [];
  lowStock: any[] = [];
  outOfStock: any[] = [];
  salesReports: any[] = [];
  categorySummary: any[] = [];
  maxChartValue = 1;
  maxCatValue = 1;
  loading = true;

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    forkJoin({
      stats: this.apiService.getDashboardStats(),
      chart: this.apiService.getSalesChartData(6),
      low: this.apiService.getDashboardLowStockProducts(),
      out: this.apiService.getDashboardOutOfStockProducts(),
      sales: this.apiService.getSalesHistory(25),
      categories: this.apiService.getCategoryStockSummary()
    }).subscribe({
      next: (res) => {
        this.stats = res.stats;
        this.salesChart = res.chart || [];
        this.maxChartValue = Math.max(1, ...this.salesChart.map(x => Math.max(x.sales || 0, x.profit || 0)));
        this.lowStock = res.low || [];
        this.outOfStock = res.out || [];
        this.salesReports = res.sales || [];
        this.categorySummary = res.categories || [];
        this.maxCatValue = Math.max(1, ...this.categorySummary.map(c => c.stockRetailValue || 0));
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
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
