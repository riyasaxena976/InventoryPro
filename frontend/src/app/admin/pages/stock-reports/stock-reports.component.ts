import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-admin-stock-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stock-reports">
      <div class="page-header">
        <div>
          <h1>Stock Reports &amp; Movement History</h1>
          <p class="subtitle">Monitor low stock, out of stock, and complete database stock movements</p>
        </div>
        <button class="btn btn-secondary btn-sm" type="button" (click)="loadData()">↻ Refresh</button>
      </div>

      <div class="stats-row" *ngIf="stats">
        <div class="mini-stat card"><span>Total Products</span><strong>{{ stats.totalProducts }}</strong></div>
        <div class="mini-stat card"><span>Total Stock Units</span><strong>{{ stats.totalStock | number }}</strong></div>
        <div class="mini-stat card warn"><span>Low Stock</span><strong>{{ lowStock.length }}</strong></div>
        <div class="mini-stat card danger"><span>Out of Stock</span><strong>{{ outOfStock.length }}</strong></div>
      </div>

      <div class="tabs mt-3">
        <button type="button" class="tab-btn" [class.active]="activeTab === 'low'" (click)="activeTab = 'low'">
          Low Stock ({{ lowStock.length }})
        </button>
        <button type="button" class="tab-btn" [class.active]="activeTab === 'out'" (click)="activeTab = 'out'">
          Out of Stock ({{ outOfStock.length }})
        </button>
        <button type="button" class="tab-btn" [class.active]="activeTab === 'movements'" (click)="activeTab = 'movements'">
          Movement History ({{ movements.length }})
        </button>
      </div>

      <div class="table-responsive" *ngIf="activeTab === 'low'">
        <table>
          <thead>
            <tr>
              <th>Product ID</th>
              <th>Product Name</th>
              <th>Brand</th>
              <th>Available Stock</th>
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
            <tr *ngIf="lowStock.length === 0">
              <td colspan="5" class="empty-cell">No low stock products.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-responsive" *ngIf="activeTab === 'out'">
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
              <td><span class="badge badge-danger">0</span></td>
            </tr>
            <tr *ngIf="outOfStock.length === 0">
              <td colspan="4" class="empty-cell">No out of stock products.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-responsive" *ngIf="activeTab === 'movements'">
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
            <tr *ngFor="let m of movements">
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
            <tr *ngIf="movements.length === 0">
              <td colspan="8" class="empty-cell">No stock movements recorded yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .stock-reports { max-width: 1360px; margin: 0 auto; }
    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 14px;
    }
    .mini-stat {
      display: flex;
      flex-direction: column;
      gap: 4px;
      span { font-size: 12.5px; color: var(--text-muted); }
      strong { font-size: 24px; color: var(--text-heading); }
      &.warn strong { color: var(--warning); }
      &.danger strong { color: var(--danger); }
    }
    .tabs {
      display: flex;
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
    .empty-cell { text-align: center; padding: 32px; color: var(--text-muted); }
  `]
})
export class AdminStockReportsComponent implements OnInit {
  stats: any;
  lowStock: any[] = [];
  outOfStock: any[] = [];
  movements: any[] = [];
  activeTab: 'low' | 'out' | 'movements' = 'low';

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    forkJoin({
      stats: this.apiService.getDashboardStats(),
      low: this.apiService.getDashboardLowStockProducts(),
      out: this.apiService.getDashboardOutOfStockProducts(),
      moves: this.apiService.getStockMovements(undefined, 200)
    }).subscribe(res => {
      this.stats = res.stats;
      this.lowStock = res.low || [];
      this.outOfStock = res.out || [];
      this.movements = res.moves || [];
    });
  }
}
