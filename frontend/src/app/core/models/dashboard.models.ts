import { Observable, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';

export interface DashboardStats {
  totalProducts: number;
  totalCategories: number;
  totalBrands: number;
  totalStock: number;
  totalSales: number;
  totalBills: number;
  todayRevenue: number;
  monthlyRevenue: number;
  grossProfit: number;
  estimatedProfit: number;
  inventoryCostValue: number;
  inventoryRetailValue: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  pendingPurchases: number;
  pendingApprovals: number;
  totalManagers: number;
  totalBillingStaff: number;
  totalStaff: number;
  pendingManagerApprovals: number;
  pendingStaffApprovals: number;
  activeDiscounts: number;
}

export interface SalesChartPoint {
  period: string;
  sales: number;
  profit: number;
  purchase: number;
}

export interface TopSellingProduct {
  productId: string;
  productCode: string;
  productName: string;
  brand: string;
  totalSold: number;
  revenue: number;
}

export interface RecentTransaction {
  transactionId: string;
  transactionType: string;
  description: string;
  amount: number;
  transactionDate: string;
}

export interface LowStockProduct {
  productId: string;
  productCode: string;
  productName: string;
  sku: string;
  brand: string;
  categoryName?: string;
  unit?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  currentStock: number;
  minimumStockLevel: number;
}

export interface CategoryStockSummary {
  categoryId: string;
  categoryName: string;
  productCount: number;
  totalStock: number;
  stockCostValue: number;
  stockRetailValue: number;
}

export interface StockMovementItem {
  stockMovementId: string;
  productId: string;
  productCode: string;
  productName: string;
  sku: string;
  brand: string;
  previousQuantity: number;
  quantityChanged: number;
  newQuantity: number;
  transactionType: string;
  reason: string;
  referenceNumber?: string;
  updatedByName: string;
  createdAt: string;
}

export interface SectionState<T> {
  loading: boolean;
  error: string | null;
  data: T;
}

export function createSectionState<T>(initialData: T): SectionState<T> {
  return {
    loading: false,
    error: null,
    data: initialData
  };
}

export function extractApiError(err: any, fallback: string): string {
  if (!err) return fallback;
  if (err.status === 0) {
    return `${fallback} (Network or CORS error reaching the API server)`;
  }
  if (err.status === 401) {
    return `${fallback} (Session expired or unauthorized - please sign in again)`;
  }
  if (err.status === 403) {
    return `${fallback} (You do not have permission to view this section)`;
  }
  const serverMessage = err.error?.message || err.error?.title || err.message;
  if (serverMessage && typeof serverMessage === 'string') {
    return err.status ? `${serverMessage} (HTTP ${err.status})` : serverMessage;
  }
  return err.status ? `${fallback} (HTTP ${err.status})` : fallback;
}

/**
 * Subscribes to a section observable independently using RxJS catchError/finalize
 * so a failure in one API request never prevents other sections from rendering.
 */
export function loadSection<T>(
  source$: Observable<T>,
  state: SectionState<T>,
  fallbackError: string,
  emptyValue: T,
  onSuccess?: (data: T) => void
): void {
  state.loading = true;
  state.error = null;

  let failed = false;
  source$
    .pipe(
      catchError((err) => {
        failed = true;
        state.error = extractApiError(err, fallbackError);
        return of(emptyValue);
      }),
      finalize(() => {
        state.loading = false;
      })
    )
    .subscribe((res) => {
      if (!failed) {
        state.data = res ?? emptyValue;
        onSuccess?.(state.data);
      }
    });
}
