import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import {
  LowStockProduct,
  createSectionState,
  loadSection
} from '../../../core/models/dashboard.models';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inventory-page">
      <div class="page-header">
        <div>
          <h1>Inventory Status</h1>
          <p class="subtitle">Live Low Stock and Out of Stock products from PostgreSQL database</p>
        </div>
        <button class="btn btn-secondary btn-sm" type="button" (click)="loadInventory()">↻ Refresh</button>
      </div>

      <div class="two-sections">
        <!-- Section 1: Low Stock Products -->
        <div class="card">
          <div class="section-head">
            <h2>Low Stock Products ({{ lowStockState.data.length }})</h2>
            <span class="badge badge-warning">Low Stock</span>
          </div>

          <div *ngIf="lowStockState.loading" class="section-loading">
            <span class="spinner"></span> Loading low-stock products...
          </div>

          <div *ngIf="lowStockState.error" class="alert alert-error section-alert">
            <span>{{ lowStockState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadLowStock()">Retry</button>
          </div>

          <div class="table-responsive" *ngIf="!lowStockState.loading && !lowStockState.error">
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Available Quantity</th>
                  <th>Min Level</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of lowStockState.data; trackBy: trackById">
                  <td>
                    <strong>{{ p.productName }}</strong>
                    <div class="sub">{{ p.productCode }} • {{ p.brand }}</div>
                  </td>
                  <td><span class="badge badge-warning">{{ p.currentStock }}</span></td>
                  <td>{{ p.minimumStockLevel }}</td>
                </tr>
                <tr *ngIf="lowStockState.data.length === 0">
                  <td colspan="3" class="empty-cell">No low stock products.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Section 2: Out of Stock Products -->
        <div class="card">
          <div class="section-head">
            <h2>Out of Stock Products ({{ outOfStockState.data.length }})</h2>
            <span class="badge badge-danger">Out of Stock</span>
          </div>

          <div *ngIf="outOfStockState.loading" class="section-loading">
            <span class="spinner"></span> Loading out-of-stock products...
          </div>

          <div *ngIf="outOfStockState.error" class="alert alert-error section-alert">
            <span>{{ outOfStockState.error }}</span>
            <button type="button" class="btn btn-sm btn-outline" (click)="loadOutOfStock()">Retry</button>
          </div>

          <div class="table-responsive" *ngIf="!outOfStockState.loading && !outOfStockState.error">
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Available Quantity</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of outOfStockState.data; trackBy: trackById">
                  <td>
                    <strong>{{ p.productName }}</strong>
                    <div class="sub">{{ p.productCode }} • {{ p.brand }}</div>
                  </td>
                  <td><span class="badge badge-danger">{{ p.currentStock }}</span></td>
                </tr>
                <tr *ngIf="outOfStockState.data.length === 0">
                  <td colspan="2" class="empty-cell">No out of stock products.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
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
    .section-loading { display: flex; align-items: center; gap: 10px; padding: 20px; color: var(--text-muted); font-size: 13px; }
    .section-alert { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .sub { font-size: 11.5px; color: var(--text-muted); }
    .empty-cell { text-align: center; padding: 28px; color: var(--text-muted); }
  `]
})
export class InventoryComponent implements OnInit {
  lowStockState = createSectionState<LowStockProduct[]>([]);
  outOfStockState = createSectionState<LowStockProduct[]>([]);

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadInventory();
  }

  loadInventory(): void {
    this.loadLowStock();
    this.loadOutOfStock();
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

  trackById(_: number, item: LowStockProduct): string {
    return item.productId;
  }
}
