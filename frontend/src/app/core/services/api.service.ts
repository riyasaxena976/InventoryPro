import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  CategoryStockSummary,
  DashboardStats,
  LowStockProduct,
  RecentTransaction,
  SalesChartPoint,
  StockMovementItem,
  TopSellingProduct
} from '../models/dashboard.models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = environment.apiUrl;
  public readonly serverBaseUrl = environment.apiUrl.replace(/\/api\/?$/, '');

  private adminDisplayNameSubject = new BehaviorSubject<string>(
    localStorage.getItem('adminDisplayName') || ''
  );
  public adminDisplayName$ = this.adminDisplayNameSubject.asObservable();

  constructor(private http: HttpClient) {}

  resolveImageUrl(url?: string | null): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url;
    }
    return `${this.serverBaseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  // Dashboard
  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.apiUrl}/dashboard/stats`);
  }

  getSalesChartData(months: number = 6): Observable<SalesChartPoint[]> {
    return this.http.get<SalesChartPoint[]>(`${this.apiUrl}/dashboard/sales-chart`, {
      params: new HttpParams().set('months', months.toString())
    });
  }

  getTopSellingProducts(topCount: number = 5): Observable<TopSellingProduct[]> {
    return this.http.get<TopSellingProduct[]>(`${this.apiUrl}/dashboard/top-selling-products`, {
      params: new HttpParams().set('topCount', topCount.toString())
    });
  }

  getRecentTransactions(count: number = 10): Observable<RecentTransaction[]> {
    return this.http.get<RecentTransaction[]>(`${this.apiUrl}/dashboard/recent-transactions`, {
      params: new HttpParams().set('count', count.toString())
    });
  }

  getDashboardLowStockProducts(): Observable<LowStockProduct[]> {
    return this.http.get<LowStockProduct[]>(`${this.apiUrl}/dashboard/low-stock`);
  }

  getDashboardOutOfStockProducts(): Observable<LowStockProduct[]> {
    return this.http.get<LowStockProduct[]>(`${this.apiUrl}/dashboard/out-of-stock`);
  }

  getCategoryStockSummary(): Observable<CategoryStockSummary[]> {
    return this.http.get<CategoryStockSummary[]>(`${this.apiUrl}/dashboard/category-summary`);
  }

  // Categories
  getAllCategories(): Observable<any> {
    return this.http.get(`${this.apiUrl}/categories`);
  }

  createCategory(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/categories`, data);
  }

  updateCategory(categoryId: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/categories/${categoryId}`, data);
  }

  deleteCategory(categoryId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/categories/${categoryId}`);
  }

  // Brands
  getAllBrands(): Observable<any> {
    return this.http.get(`${this.apiUrl}/brands`);
  }

  createBrand(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/brands`, data);
  }

  updateBrand(brandId: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/brands/${brandId}`, data);
  }

  deleteBrand(brandId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/brands/${brandId}`);
  }

  // Products (with server-side search & filter support)
  getAllProducts(
    includeInactive = false,
    filters?: { search?: string; categoryId?: string; brand?: string; stockStatus?: string }
  ): Observable<any> {
    let params = new HttpParams().set('includeInactive', includeInactive.toString());
    if (filters?.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters?.categoryId) params = params.set('categoryId', filters.categoryId);
    if (filters?.brand) params = params.set('brand', filters.brand);
    if (filters?.stockStatus && filters.stockStatus !== 'all') {
      params = params.set('stockStatus', filters.stockStatus);
    }
    return this.http.get(`${this.apiUrl}/products`, { params });
  }

  getStaffCatalog(search?: string, categoryId?: string): Observable<any> {
    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (categoryId) params = params.set('categoryId', categoryId);
    return this.http.get(`${this.apiUrl}/products/staff-catalog`, { params });
  }

  getProductById(productId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/products/${productId}`);
  }

  getLowStockProducts(): Observable<any> {
    return this.http.get(`${this.apiUrl}/products/low-stock`);
  }

  getOutOfStockProducts(): Observable<any> {
    return this.http.get(`${this.apiUrl}/products/out-of-stock`);
  }

  getStockMovements(
    productId?: string,
    count: number = 200,
    filters?: { fromDate?: string; toDate?: string; transactionType?: string }
  ): Observable<StockMovementItem[]> {
    let params = new HttpParams().set('count', count.toString());
    if (productId) params = params.set('productId', productId);
    if (filters?.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters?.toDate) params = params.set('toDate', filters.toDate);
    if (filters?.transactionType && filters.transactionType !== 'all') {
      params = params.set('transactionType', filters.transactionType);
    }
    return this.http.get<StockMovementItem[]>(`${this.apiUrl}/products/stock-movements`, { params });
  }

  uploadProductImage(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.apiUrl}/products/upload-image`, formData);
  }

  createProduct(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/products`, data);
  }

  updateProduct(productId: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/products/${productId}`, data);
  }

  deleteProduct(productId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/products/${productId}`);
  }

  updateProductStock(productId: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/products/${productId}/stock`, data);
  }

  // User Approvals (Managers & Staff)
  getAllRegistrations(status?: string, role?: string): Observable<any> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (role) params = params.set('role', role);
    return this.http.get(`${this.apiUrl}/staff/all`, { params });
  }

  getPendingStaffApprovals(): Observable<any> {
    return this.http.get(`${this.apiUrl}/staff/pending-approvals`);
  }

  getApprovedStaff(): Observable<any> {
    return this.http.get(`${this.apiUrl}/staff/approved`);
  }

  getRejectedStaff(): Observable<any> {
    return this.http.get(`${this.apiUrl}/staff/rejected`);
  }

  approveStaff(detailId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/staff/${detailId}/approve`, {});
  }

  rejectStaff(detailId: string, rejectionReason: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/staff/${detailId}/reject`, { rejectionReason });
  }

  deactivateStaff(detailId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/staff/${detailId}/deactivate`, {});
  }

  reactivateStaff(detailId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/staff/${detailId}/reactivate`, {});
  }

  // Discounts
  getAllDiscounts(): Observable<any> {
    return this.http.get(`${this.apiUrl}/discounts`);
  }

  getActiveDiscounts(): Observable<any> {
    return this.http.get(`${this.apiUrl}/discounts/active`);
  }

  createDiscount(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/discounts`, data);
  }

  updateDiscount(discountId: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/discounts/${discountId}`, data);
  }

  toggleDiscount(discountId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/discounts/${discountId}/toggle`, {});
  }

  deleteDiscount(discountId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/discounts/${discountId}`);
  }

  // Billing & Sales
  createSale(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/billing/create-sale`, data);
  }

  getSalesHistory(count: number = 100): Observable<any> {
    return this.http.get(`${this.apiUrl}/billing/history`, {
      params: new HttpParams().set('count', count.toString())
    });
  }

  cancelSale(saleId: string, reason: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/billing/${saleId}/cancel`, { reason });
  }

  getInvoice(invoiceNumber: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/billing/invoice/${invoiceNumber}`);
  }

  // Settings
  getSettings(): Observable<any> {
    return this.http.get(`${this.apiUrl}/settings`).pipe(
      tap((s: any) => {
        if (s?.administratorName) {
          localStorage.setItem('adminDisplayName', s.administratorName);
          this.adminDisplayNameSubject.next(s.administratorName);
        }
      })
    );
  }

  updateSettings(data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/settings`, data).pipe(
      tap((s: any) => {
        const name = s?.administratorName || '';
        if (name) {
          localStorage.setItem('adminDisplayName', name);
        } else {
          localStorage.removeItem('adminDisplayName');
        }
        this.adminDisplayNameSubject.next(name);
      })
    );
  }
}
