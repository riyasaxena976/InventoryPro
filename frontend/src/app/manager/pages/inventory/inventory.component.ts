import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inventory-page">
      <div class="page-header">
        <div>
          <h1>Inventory Status</h1>
          <p class="subtitle">Live Low Stock and Out of Stock products from SQL Server</p>
        </div>
        <button class="btn btn-secondary btn-sm" type="button" (click)="loadInventory()">↻ Refresh</button>
      </div>

      <div class="two-sections" *ngIf="!loading">
        <!-- Section 1: Low Stock Products -->
        <div class="card">
          <div class="section-head">
            <h2>Low Stock Products ({{ lowStockProducts.length }})</h2>
            <span class="badge badge-warning">Low Stock</span>
          </div>
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Available Quantity</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of lowStockProducts; trackBy: trackById">
                  <td><strong>{{ p.productName }}</strong></td>
                  <td><span class="badge badge-warning">{{ p.currentStock }}</span></td>
                </tr>
                <tr *ngIf="lowStockProducts.length === 0">
                  <td colspan="2" class="empty-cell">No low stock products.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Section 2: Out of Stock Products -->
        <div class="card">
          <div class="section-head">
            <h2>Out of Stock Products ({{ outOfStockProducts.length }})</h2>
            <span class="badge badge-danger">Out of Stock</span>
          </div>
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Available Quantity</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of outOfStockProducts; trackBy: trackById">
                  <td><strong>{{ p.productName }}</strong></td>
                  <td><span class="badge badge-danger">{{ p.currentStock }}</span></td>
                </tr>
                <tr *ngIf="outOfStockProducts.length === 0">
                  <td colspan="2" class="empty-cell">No out of stock products.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card text-center" *ngIf="loading">
        <span class="spinner"></span> Loading inventory status...
      </div>
    </div>
  `,
  styles: [`
    .inventory-page { max-width: 1200px; margin: 0 auto; }
    .two-sections {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      align-items: start;
      @media (max-width: 820px) {
        grid-template-columns: 1fr;
      }
    }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
      h2 { margin: 0; font-size: 17px; }
    }
    .empty-cell { text-align: center; padding: 28px; color: var(--text-muted); }
  `]
})
export class InventoryComponent implements OnInit {
  lowStockProducts: any[] = [];
  outOfStockProducts: any[] = [];
  loading = true;

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadInventory();
  }

  loadInventory(): void {
    this.loading = true;
    forkJoin({
      low: this.apiService.getDashboardLowStockProducts(),
      out: this.apiService.getDashboardOutOfStockProducts()
    }).subscribe({
      next: (res) => {
        this.lowStockProducts = res.low || [];
        this.outOfStockProducts = res.out || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  trackById(_: number, item: any): string {
    return item.productId;
  }
}
