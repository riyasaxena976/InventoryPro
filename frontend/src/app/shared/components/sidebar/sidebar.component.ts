import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LayoutService } from '../../../core/services/layout.service';

interface MenuItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="sidebar-backdrop no-print" *ngIf="mobileOpen" (click)="closeMobile()"></div>

    <aside class="sidebar no-print" [class.mobile-open]="mobileOpen">
      <div class="sidebar-header">
        <div class="brand">
          <div class="logo">📊</div>
          <div>
            <span class="app-name">InventoryPro</span>
            <span class="app-sub">Retail Management</span>
          </div>
        </div>
        <button class="close-mobile-btn" type="button" (click)="closeMobile()">✕</button>
      </div>

      <nav class="sidebar-nav">
        <a
          *ngFor="let item of menuItems"
          [routerLink]="item.route"
          routerLinkActive="active"
          (click)="closeMobile()"
          class="nav-item">
          <span class="icon">{{ item.icon }}</span>
          <span class="label">{{ item.label }}</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <button (click)="logout()" class="logout-btn" type="button">
          <span class="icon">🚪</span>
          <span class="label">Logout</span>
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar-backdrop {
      display: none;

      @media (max-width: 960px) {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(4, 15, 36, 0.55);
        z-index: 1090;
      }
    }

    .sidebar {
      background: linear-gradient(180deg, #062653 0%, #082B63 100%);
      color: #FFFFFF;
      width: 265px;
      height: 100vh;
      display: flex;
      flex-direction: column;
      position: sticky;
      top: 0;
      border-right: 1px solid rgba(255, 255, 255, 0.1);
      z-index: 1100;
      transition: transform 0.25s ease;

      @media (max-width: 960px) {
        position: fixed;
        left: 0;
        top: 0;
        transform: translateX(-100%);
        width: 270px;
        box-shadow: 4px 0 24px rgba(0, 0, 0, 0.35);

        &.mobile-open {
          transform: translateX(0);
        }
      }
    }

    :host-context([data-theme="dark"]) .sidebar,
    :host-context(body.dark-theme) .sidebar {
      background: linear-gradient(180deg, #050D1A 0%, #0B192C 100%);
      border-right-color: #1E293B;
    }

    .sidebar-header {
      padding: 18px 20px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      display: flex;
      align-items: center;
      justify-content: space-between;

      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .logo {
        font-size: 24px;
      }

      .app-name {
        display: block;
        font-weight: 700;
        font-size: 16px;
        line-height: 1.2;
      }

      .app-sub {
        display: block;
        font-size: 11px;
        color: rgba(255, 255, 255, 0.65);
      }

      .close-mobile-btn {
        display: none;
        background: rgba(255, 255, 255, 0.12);
        border: none;
        color: white;
        width: 30px;
        height: 30px;
        border-radius: 6px;
        cursor: pointer;

        @media (max-width: 960px) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
      }
    }

    .sidebar-nav {
      flex: 1;
      padding: 14px 0;
      overflow-y: auto;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 20px;
      color: rgba(255, 255, 255, 0.78);
      text-decoration: none;
      transition: all 0.2s ease;
      border-left: 3px solid transparent;
      cursor: pointer;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #FFFFFF;
      }

      &.active {
        background: #0866D9;
        color: #FFFFFF;
        border-left-color: #FFFFFF;
        font-weight: 600;
      }

      .icon {
        font-size: 18px;
        width: 24px;
        text-align: center;
      }

      .label {
        font-size: 13.5px;
      }
    }

    .sidebar-footer {
      padding: 14px 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
    }

    .logout-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      padding: 11px;
      background: rgba(255, 255, 255, 0.1);
      border: none;
      border-radius: 8px;
      color: #FFFFFF;
      cursor: pointer;
      transition: background 0.2s ease;
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;

      &:hover {
        background: #EF4444;
      }
    }
  `]
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() role: string = '';
  mobileOpen = false;
  private sub?: Subscription;

  adminMenuItems: MenuItem[] = [
    { label: 'Dashboard', route: '/admin/dashboard', icon: '📊' },
    { label: 'User Approvals', route: '/admin/staff-approvals', icon: '👥' },
    { label: 'Discounts & Offers', route: '/admin/discounts', icon: '🏷️' },
    { label: 'Products & Financials', route: '/admin/products', icon: '📦' },
    { label: 'Categories', route: '/admin/categories', icon: '📂' },
    { label: 'Billing History', route: '/admin/billing-history', icon: '🧾' },
    { label: 'Stock Reports', route: '/admin/stock-reports', icon: '📋' },
    { label: 'Settings', route: '/admin/settings', icon: '⚙️' }
  ];

  managerMenuItems: MenuItem[] = [
    { label: 'Dashboard', route: '/manager/dashboard', icon: '📊' },
    { label: 'Products', route: '/manager/products', icon: '📦' },
    { label: 'Categories', route: '/manager/categories', icon: '📂' },
    { label: 'Brands', route: '/manager/brands', icon: '🏢' },
    { label: 'Inventory', route: '/manager/inventory', icon: '📋' },
    { label: 'Billing History', route: '/manager/billing-history', icon: '🧾' }
  ];

  staffMenuItems: MenuItem[] = [
    { label: 'Dashboard', route: '/staff/dashboard', icon: '📊' },
    { label: 'New Billing (POS)', route: '/staff/billing', icon: '🧾' },
    { label: 'My Billing History', route: '/staff/sales-history', icon: '📈' }
  ];

  constructor(
    private authService: AuthService,
    private layoutService: LayoutService
  ) {}

  ngOnInit(): void {
    this.sub = this.layoutService.sidebarState$.subscribe(open => {
      this.mobileOpen = open;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get menuItems(): MenuItem[] {
    switch (this.role) {
      case 'Admin':
        return this.adminMenuItems;
      case 'Manager':
        return this.managerMenuItems;
      case 'Staff':
        return this.staffMenuItems;
      default:
        return [];
    }
  }

  closeMobile(): void {
    this.layoutService.closeSidebar();
  }

  logout(): void {
    this.authService.logout();
    window.location.href = '/login';
  }
}
