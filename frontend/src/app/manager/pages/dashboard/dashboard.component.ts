import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-manager-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1>Manager Dashboard</h1>
          <p class="subtitle">Manage products, categories, brands, stock levels, and track store sales</p>
        </div>
        <div class="quick-links">
          <a routerLink="/manager/products" class="btn btn-primary btn-sm">+ Manage Products</a>
          <a routerLink="/manager/inventory" class="btn btn-secondary btn-sm">View Low/Out Stock</a>
        </div>
      </div>

      <div class="stats-grid" *ngIf="stats">
        <div class="stat-card">
          <div class="stat-icon">📦</div>
          <div class="stat-content">
            <h3>Total Products</h3>
            <p class="stat-value">{{ stats.totalProducts | number }}</p>
            <small>{{ stats.totalCategories }} Categories • {{ stats.totalBrands }} Brands</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📊</div>
          <div class="stat-content">
            <h3>Total Stock</h3>
            <p class="stat-value">{{ stats.totalStock | number }}</p>
            <small>Total units in inventory</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">⚠️</div>
          <div class="stat-content">
            <h3>Low Stock Products</h3>
            <p class="stat-value warn">{{ stats.lowStockProducts | number }}</p>
            <small>At or below minimum level</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">❌</div>
          <div class="stat-content">
            <h3>Out of Stock</h3>
            <p class="stat-value danger">{{ stats.outOfStockProducts | number }}</p>
            <small>Needs immediate restock</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">💰</div>
          <div class="stat-content">
            <h3>Sales Overview</h3>
            <p class="stat-value">₹{{ stats.totalSales | number: '1.2-2' }}</p>
            <small>Today: ₹{{ stats.todayRevenue | number: '1.2-2' }} ({{ stats.totalBills }} bills)</small>
          </div>
        </div>
      </div>

      <div class="dashboard-grid mt-3" *ngIf="stats">
        <div class="card">
          <div class="card-head">
            <h3>Low Stock Alerts</h3>
            <a routerLink="/manager/inventory" class="link-sm">Inventory →</a>
          </div>
          <div class="alert-list" *ngIf="lowStock.length; else healthy">
            <div class="alert-item" *ngFor="let p of lowStock.slice(0, 8)">
              <div>
                <strong>{{ p.productName }}</strong>
                <small>{{ p.productCode }} • {{ p.brand }}</small>
              </div>
              <span class="badge badge-warning">{{ p.currentStock }} left</span>
            </div>
          </div>
          <ng-template #healthy>
            <p class="muted-empty">No low stock products.</p>
          </ng-template>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Recent Stock Movements</h3>
            <a routerLink="/manager/products" class="link-sm">Products →</a>
          </div>
          <div class="alert-list" *ngIf="movements.length; else noMoves">
            <div class="alert-item" *ngFor="let m of movements.slice(0, 8)">
              <div>
                <strong>{{ m.productName }}</strong>
                <small>{{ m.reason }} • {{ m.createdAt | date: 'dd/MM HH:mm' }}</small>
              </div>
              <span class="badge" [class.badge-success]="m.quantityChanged > 0" [class.badge-danger]="m.quantityChanged < 0">
                {{ m.quantityChanged > 0 ? '+' + m.quantityChanged : m.quantityChanged }} ({{ m.newQuantity }})
              </span>
            </div>
          </div>
          <ng-template #noMoves>
            <p class="muted-empty">No recent stock movements.</p>
          </ng-template>
        </div>
      </div>

      <div class="card text-center" *ngIf="!stats">
        <span class="spinner"></span> Loading Manager dashboard...
      </div>
    </div>
  `,
  styles: [`
    .dashboard { max-width: 1360px; margin: 0 auto; }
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
        h3 { font-size: 13px; color: var(--text-muted); margin: 0 0 4px; }
        .stat-value { font-size: 22px; font-weight: 700; color: var(--text-heading); margin: 0; }
        .stat-value.warn { color: var(--warning); }
        .stat-value.danger { color: var(--danger); }
        small { font-size: 11.5px; color: var(--text-muted); }
      }
    }
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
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
    .alert-list { display: flex; flex-direction: column; gap: 10px; }
    .alert-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--bg-surface-alt);
      border: 1px solid var(--border-color);
      strong { display: block; font-size: 13px; color: var(--text-heading); }
      small { font-size: 11.5px; color: var(--text-muted); }
    }
    .muted-empty { text-align: center; padding: 24px; color: var(--text-muted); }
  `]
})
export class DashboardComponent implements OnInit {
  stats: any;
  lowStock: any[] = [];
  movements: any[] = [];

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    forkJoin({
      stats: this.apiService.getDashboardStats(),
      low: this.apiService.getDashboardLowStockProducts(),
      moves: this.apiService.getStockMovements(undefined, 10)
    }).subscribe(res => {
      this.stats = res.stats;
      this.lowStock = res.low || [];
      this.movements = res.moves || [];
    });
  }
}
