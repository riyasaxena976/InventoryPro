import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

export const APP_ROUTES: Routes = [
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/pages/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'admin',
    canActivate: [AuthGuard],
    data: { roles: ['Admin'] },
    loadComponent: () => import('./layouts/admin-layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./admin/pages/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'staff-approvals',
        loadComponent: () => import('./admin/pages/staff-approvals/staff-approvals.component').then(m => m.StaffApprovalsComponent)
      },
      {
        path: 'discounts',
        loadComponent: () => import('./admin/pages/discounts/discounts.component').then(m => m.AdminDiscountsComponent)
      },
      {
        path: 'categories',
        loadComponent: () => import('./manager/pages/categories/categories.component').then(m => m.CategoriesComponent)
      },
      {
        path: 'products',
        loadComponent: () => import('./admin/pages/products/admin-products.component').then(m => m.AdminProductsComponent)
      },
      {
        path: 'billing-history',
        loadComponent: () => import('./shared/pages/billing-history/billing-history.component').then(m => m.BillingHistoryComponent)
      },
      {
        path: 'stock-reports',
        loadComponent: () => import('./admin/pages/stock-reports/stock-reports.component').then(m => m.AdminStockReportsComponent)
      },
      {
        path: 'settings',
        loadComponent: () => import('./admin/pages/settings/settings.component').then(m => m.SettingsComponent)
      }
    ]
  },
  {
    path: 'manager',
    canActivate: [AuthGuard],
    data: { roles: ['Manager'] },
    loadComponent: () => import('./layouts/manager-layout/manager-layout.component').then(m => m.ManagerLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./manager/pages/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'categories',
        loadComponent: () => import('./manager/pages/categories/categories.component').then(m => m.CategoriesComponent)
      },
      {
        path: 'brands',
        loadComponent: () => import('./manager/pages/brands/brands.component').then(m => m.BrandsComponent)
      },
      {
        path: 'products',
        loadComponent: () => import('./manager/pages/products/products.component').then(m => m.ProductsComponent)
      },
      {
        path: 'inventory',
        loadComponent: () => import('./manager/pages/inventory/inventory.component').then(m => m.InventoryComponent)
      },
      {
        path: 'billing-history',
        loadComponent: () => import('./shared/pages/billing-history/billing-history.component').then(m => m.BillingHistoryComponent)
      }
    ]
  },
  {
    path: 'staff',
    canActivate: [AuthGuard],
    data: { roles: ['Staff'] },
    loadComponent: () => import('./layouts/staff-layout/staff-layout.component').then(m => m.StaffLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./staff/pages/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'billing',
        loadComponent: () => import('./staff/pages/billing/billing.component').then(m => m.BillingComponent)
      },
      {
        path: 'sales-history',
        loadComponent: () => import('./staff/pages/sales-history/sales-history.component').then(m => m.SalesHistoryComponent)
      }
    ]
  },
  {
    path: '**',
    loadComponent: () => import('./shared/pages/not-found/not-found.component').then(m => m.NotFoundComponent)
  }
];
