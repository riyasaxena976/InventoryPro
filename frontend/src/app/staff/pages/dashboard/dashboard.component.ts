import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-staff-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <div class="page-header">
        <div>
          <h1>Billing Staff Dashboard</h1>
          <p class="subtitle">Welcome, {{ staffName }} ({{ staffCode }})</p>
        </div>
        <a routerLink="/staff/billing" class="btn btn-primary">+ New Billing (POS)</a>
      </div>

      <div class="stats-grid" *ngIf="stats">
        <div class="stat-card">
          <div class="stat-icon">💰</div>
          <div class="stat-content">
            <h3>My Today's Sales</h3>
            <p class="stat-value">₹{{ stats.todayRevenue | number: '1.2-2' }}</p>
            <small>Completed today</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">🧾</div>
          <div class="stat-content">
            <h3>My Total Bills</h3>
            <p class="stat-value">{{ stats.totalBills }}</p>
            <small>Invoices generated</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📈</div>
          <div class="stat-content">
            <h3>My Monthly Revenue</h3>
            <p class="stat-value">₹{{ stats.monthlyRevenue | number: '1.2-2' }}</p>
            <small>Total billed: ₹{{ stats.totalSales | number: '1.2-2' }}</small>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📦</div>
          <div class="stat-content">
            <h3>Available Catalog</h3>
            <p class="stat-value">{{ stats.totalProducts }}</p>
            <small>{{ stats.totalCategories }} Categories ready for billing</small>
          </div>
        </div>
      </div>

      <div class="card mt-3" *ngIf="!loading">
        <div class="card-head">
          <h3>My Recent Bills</h3>
          <a routerLink="/staff/sales-history" class="link-sm">View All →</a>
        </div>
        <div class="table-responsive" *ngIf="recentSales.length; else noBills">
          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date &amp; Time</th>
                <th>Customer</th>
                <th>Payment</th>
                <th>Final Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let s of recentSales; trackBy: trackBySaleId">
                <td><strong>{{ s.invoiceNumber }}</strong></td>
                <td>{{ s.saleDate | date: 'dd/MM/yyyy hh:mm a' }}</td>
                <td>{{ s.customerName }}</td>
                <td><span class="badge badge-info">{{ s.paymentMethod }}</span></td>
                <td><strong>₹{{ s.grandTotal | number: '1.2-2' }}</strong></td>
                <td><span class="badge" [ngClass]="'badge-' + s.saleStatus.toLowerCase()">{{ s.saleStatus }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #noBills>
          <p class="muted-empty">No bills generated yet. Click "+ New Billing (POS)" to create your first bill.</p>
        </ng-template>
      </div>

      <div class="card text-center" *ngIf="loading">
        <span class="spinner"></span> Loading Staff dashboard...
      </div>
    </div>
  `,
  styles: [`
    .dashboard { max-width: 1320px; margin: 0 auto; }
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
        small { font-size: 11.5px; color: var(--text-muted); }
      }
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
      h3 { margin: 0; }
    }
    .link-sm { color: var(--primary-blue); font-size: 13px; font-weight: 600; text-decoration: none; }
    .muted-empty { text-align: center; padding: 24px; color: var(--text-muted); }
  `]
})
export class DashboardComponent implements OnInit {
  stats: any;
  recentSales: any[] = [];
  staffName = '';
  staffCode = '';
  loading = true;

  constructor(private apiService: ApiService, private authService: AuthService) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    this.staffName = user?.fullName || 'Billing Staff';
    this.staffCode = user?.staffDetail?.staffId || user?.username || '';

    forkJoin({
      stats: this.apiService.getDashboardStats(),
      sales: this.apiService.getSalesHistory(8)
    }).subscribe({
      next: (res) => {
        this.stats = res.stats;
        this.recentSales = res.sales || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  trackBySaleId(_: number, item: any): string {
    return item.saleId;
  }
}
