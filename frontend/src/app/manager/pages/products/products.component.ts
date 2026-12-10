import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="products">
      <div class="page-header">
        <div>
          <h1>Product Management</h1>
          <p class="subtitle">Add, edit, delete products, upload images, and manage pricing &amp; stock</p>
        </div>
        <button (click)="openAddModal()" class="btn btn-primary" type="button">+ Add Product</button>
      </div>

      <div *ngIf="feedback" class="alert" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <div class="filter-bar">
        <input
          type="text"
          [ngModel]="searchTerm"
          (ngModelChange)="onSearchChange($event)"
          placeholder="Search by Product Name, Product ID, SKU, or Brand..."
          class="search-grow"
        />
        <select [(ngModel)]="stockFilter" (ngModelChange)="loadProducts()">
          <option value="all">All Products</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
        <select [(ngModel)]="selectedCategory" (ngModelChange)="loadProducts()">
          <option value="">All Categories</option>
          <option *ngFor="let c of categories" [value]="c.categoryId">{{ c.categoryName }}</option>
        </select>
        <select [(ngModel)]="selectedBrand" (ngModelChange)="loadProducts()">
          <option value="">All Brands</option>
          <option *ngFor="let b of brands" [value]="b.brandName">{{ b.brandName }}</option>
        </select>
      </div>

      <div class="table-responsive" *ngIf="!loading">
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Product Name</th>
              <th>Brand</th>
              <th>Category</th>
              <th>Product ID</th>
              <th>Stock Qty</th>
              <th>Selling Price</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of pagedProducts; trackBy: trackById">
              <td>
                <img
                  *ngIf="product.primaryImageUrl"
                  [src]="apiService.resolveImageUrl(product.primaryImageUrl)"
                  alt="{{ product.productName }}"
                  class="prod-thumb"
                />
                <span *ngIf="!product.primaryImageUrl" class="thumb-placeholder">📦</span>
              </td>
              <td>
                <strong>{{ product.productName }}</strong>
                <div class="muted-sub" *ngIf="product.sizeOrWeight">{{ product.sizeOrWeight }}</div>
              </td>
              <td>{{ product.brand }}</td>
              <td>{{ product.categoryName }}</td>
              <td><strong>{{ product.productCode }}</strong></td>
              <td>
                <span
                  class="badge"
                  [class.badge-success]="product.currentStock > product.minimumStockLevel"
                  [class.badge-warning]="product.currentStock > 0 && product.currentStock <= product.minimumStockLevel"
                  [class.badge-danger]="product.currentStock === 0">
                  {{ product.currentStock }}
                </span>
              </td>
              <td><strong>₹{{ product.sellingPrice | number: '1.2-2' }}</strong></td>
              <td>
                <span class="badge" [class.badge-success]="product.isActive" [class.badge-danger]="!product.isActive">
                  {{ product.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>
                <div class="actions">
                  <button (click)="editProduct(product)" class="btn btn-sm btn-secondary" type="button">Edit</button>
                  <button (click)="askDeleteProduct(product)" class="btn btn-sm btn-danger" type="button">Delete</button>
                </div>
              </td>
            </tr>
            <tr *ngIf="pagedProducts.length === 0">
              <td colspan="9" class="empty-cell">No products match your search criteria.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="pagination-bar" *ngIf="products.length > pageSize">
        <span>Showing {{ (currentPage - 1) * pageSize + 1 }}–{{ Math.min(currentPage * pageSize, products.length) }} of {{ products.length }} products</span>
        <div class="page-btns">
          <button type="button" class="btn btn-sm btn-outline" [disabled]="currentPage === 1" (click)="setPage(currentPage - 1)">← Prev</button>
          <span class="page-num">Page {{ currentPage }} of {{ totalPages }}</span>
          <button type="button" class="btn btn-sm btn-outline" [disabled]="currentPage >= totalPages" (click)="setPage(currentPage + 1)">Next →</button>
        </div>
      </div>

      <div class="card text-center" *ngIf="loading">
        <span class="spinner"></span> Loading products...
      </div>

      <!-- Detailed Add / Edit Product Modal -->
      <div class="modal-backdrop" *ngIf="showModal">
        <div class="modal-dialog" style="max-width: 760px;">
          <div class="modal-header">
            <h2>{{ editingProduct ? 'Edit Product' : 'Add New Product' }}</h2>
            <button type="button" class="close-btn" (click)="closeModal()">×</button>
          </div>

          <form [formGroup]="form" (ngSubmit)="saveProduct()" class="modal-body">
            <div *ngIf="modalError" class="alert alert-error">{{ modalError }}</div>

            <div class="grid-2">
              <div class="form-group">
                <label>Product Name *</label>
                <input type="text" formControlName="productName" placeholder="e.g. Fortune Sunlite Refined Oil" />
              </div>

              <div class="form-group">
                <label>Size / Weight *</label>
                <input type="text" formControlName="sizeOrWeight" placeholder="e.g. 1L, 500g, 180ml" />
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label>Category *</label>
                <select formControlName="categoryId">
                  <option value="">Select Category</option>
                  <option *ngFor="let c of categories" [value]="c.categoryId">{{ c.categoryName }}</option>
                </select>
              </div>

              <div class="form-group">
                <label>Brand *</label>
                <input type="text" formControlName="brand" list="brandSuggestions" placeholder="Select or type brand name" />
                <datalist id="brandSuggestions">
                  <option *ngFor="let b of brands" [value]="b.brandName"></option>
                </datalist>
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label>Product ID (Auto-generated if blank)</label>
                <input type="text" formControlName="productCode" [readonly]="!!editingProduct" placeholder="Auto-generated e.g. PRD-0201" />
              </div>
              <div class="form-group">
                <label>SKU (Auto-generated if blank)</label>
                <input type="text" formControlName="sku" [readonly]="!!editingProduct" placeholder="Auto-generated unique SKU" />
              </div>
            </div>

            <div class="grid-3">
              <div class="form-group">
                <label>Purchase Price (₹) *</label>
                <input type="number" step="0.01" formControlName="purchasePrice" />
              </div>
              <div class="form-group">
                <label>MRP (₹) *</label>
                <input type="number" step="0.01" formControlName="mrp" />
              </div>
              <div class="form-group">
                <label>Selling Price (₹) *</label>
                <input type="number" step="0.01" formControlName="sellingPrice" />
                <small class="error-hint" *ngIf="form.get('sellingPrice')?.value > form.get('mrp')?.value">
                  Selling Price cannot exceed MRP
                </small>
              </div>
            </div>

            <div class="grid-3">
              <div class="form-group">
                <label>{{ editingProduct ? 'Current Stock' : 'Initial Stock' }} *</label>
                <input type="number" formControlName="stockQuantity" />
              </div>
              <div class="form-group">
                <label>Minimum Stock Level *</label>
                <input type="number" formControlName="minimumStockLevel" />
              </div>
              <div class="form-group">
                <label>Unit *</label>
                <select formControlName="unit">
                  <option value="Piece">Piece</option>
                  <option value="Pack">Pack</option>
                  <option value="Bottle">Bottle</option>
                  <option value="Liter">Liter</option>
                  <option value="Jar">Jar</option>
                  <option value="Bag">Bag</option>
                  <option value="Box">Box</option>
                  <option value="Carton">Carton</option>
                  <option value="Tube">Tube</option>
                  <option value="Can">Can</option>
                  <option value="Pouch">Pouch</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label>Upload Product Image</label>
                <input type="file" accept="image/*" (change)="onFileSelected($event)" />
                <small class="muted-sub" *ngIf="uploadingImage">Uploading image...</small>
              </div>
              <div class="form-group">
                <label>Image URL</label>
                <input type="text" formControlName="imageUrl" placeholder="/uploads/products/..." />
              </div>
            </div>

            <div class="form-group">
              <label>Description</label>
              <textarea rows="2" formControlName="description" placeholder="Product packaging and description"></textarea>
            </div>

            <div class="modal-footer" style="margin: 16px -20px -20px;">
              <button type="button" class="btn btn-outline" (click)="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving || form.get('sellingPrice')?.value > form.get('mrp')?.value">
                {{ saving ? 'Saving...' : (editingProduct ? 'Update Product' : 'Save Product') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div class="modal-backdrop" *ngIf="deleteTarget">
        <div class="modal-dialog" style="max-width: 440px;">
          <div class="modal-header">
            <h2>Delete Product</h2>
            <button type="button" class="close-btn" (click)="deleteTarget = null">×</button>
          </div>
          <div class="modal-body">
            <p>Delete product <strong>{{ deleteTarget.productName }}</strong> ({{ deleteTarget.productCode }})?</p>
            <p class="mt-1" style="font-size: 12.5px;">Historical billing and transaction records remain completely preserved.</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" (click)="deleteTarget = null">Cancel</button>
            <button type="button" class="btn btn-danger" (click)="confirmDeleteProduct()" [disabled]="deleting">
              {{ deleting ? 'Deleting...' : 'Confirm Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .products { max-width: 1360px; margin: 0 auto; }
    .prod-thumb {
      width: 42px;
      height: 42px;
      border-radius: 8px;
      object-fit: cover;
      border: 1px solid var(--border-color);
      background: #FFF;
    }
    .thumb-placeholder {
      display: inline-flex;
      width: 42px;
      height: 42px;
      border-radius: 8px;
      align-items: center;
      justify-content: center;
      background: var(--bg-surface-alt);
      border: 1px solid var(--border-color);
      font-size: 18px;
    }
    .muted-sub { font-size: 11.5px; color: var(--text-muted); }
    .error-hint { color: var(--danger); font-size: 11.5px; display: block; margin-top: 4px; }
    .actions { display: flex; gap: 6px; }
    .empty-cell { text-align: center; padding: 36px; color: var(--text-muted); }
    .pagination-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-top: 14px;
      font-size: 13px;
      color: var(--text-muted);
      .page-btns { display: flex; align-items: center; gap: 10px; }
      .page-num { font-weight: 600; color: var(--text-heading); }
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      @media (max-width: 600px) { grid-template-columns: 1fr; }
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      @media (max-width: 640px) { grid-template-columns: 1fr; }
    }
  `]
})
export class ProductsComponent implements OnInit, OnDestroy {
  Math = Math;
  products: any[] = [];
  pagedProducts: any[] = [];
  categories: any[] = [];
  brands: any[] = [];
  loading = true;
  searchTerm = '';
  selectedCategory = '';
  selectedBrand = '';
  stockFilter = 'all';
  currentPage = 1;
  pageSize = 20;
  totalPages = 1;

  showModal = false;
  editingProduct: any = null;
  deleteTarget: any = null;
  saving = false;
  deleting = false;
  uploadingImage = false;
  feedback = '';
  feedbackError = false;
  modalError = '';
  form: FormGroup;

  private searchSubject = new Subject<string>();
  private sub?: Subscription;

  constructor(public apiService: ApiService, private fb: FormBuilder) {
    this.form = this.fb.group({
      productName: ['', Validators.required],
      sizeOrWeight: ['', Validators.required],
      categoryId: ['', Validators.required],
      brand: ['', Validators.required],
      productCode: [''],
      sku: [''],
      purchasePrice: [0, [Validators.required, Validators.min(0)]],
      mrp: [0, [Validators.required, Validators.min(1)]],
      sellingPrice: [0, [Validators.required, Validators.min(1)]],
      stockQuantity: [10, [Validators.required, Validators.min(0)]],
      minimumStockLevel: [10, [Validators.required, Validators.min(0)]],
      unit: ['Piece', Validators.required],
      imageUrl: [''],
      description: ['']
    });
  }

  ngOnInit(): void {
    this.sub = this.searchSubject
      .pipe(debounceTime(250), distinctUntilChanged())
      .subscribe(term => {
        this.searchTerm = term;
        this.loadProducts();
      });

    this.apiService.getAllCategories().subscribe(cats => this.categories = cats || []);
    this.apiService.getAllBrands().subscribe(brands => this.brands = brands || []);
    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  onSearchChange(term: string): void {
    this.searchTerm = term;
    this.searchSubject.next(term);
  }

  loadProducts(): void {
    this.loading = true;
    this.apiService.getAllProducts(false, {
      search: this.searchTerm,
      categoryId: this.selectedCategory,
      brand: this.selectedBrand,
      stockStatus: this.stockFilter
    }).subscribe({
      next: (data) => {
        this.products = data || [];
        this.totalPages = Math.max(1, Math.ceil(this.products.length / this.pageSize));
        this.setPage(1);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  setPage(page: number): void {
    this.currentPage = Math.max(1, Math.min(page, this.totalPages));
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedProducts = this.products.slice(start, start + this.pageSize);
  }

  openAddModal(): void {
    this.editingProduct = null;
    this.modalError = '';
    this.form.reset({
      productName: '',
      sizeOrWeight: '',
      categoryId: this.categories[0]?.categoryId || '',
      brand: '',
      productCode: '',
      sku: '',
      purchasePrice: 0,
      mrp: 0,
      sellingPrice: 0,
      stockQuantity: 25,
      minimumStockLevel: 10,
      unit: 'Piece',
      imageUrl: '',
      description: ''
    });
    this.showModal = true;
  }

  editProduct(product: any): void {
    this.editingProduct = product;
    this.modalError = '';
    this.form.patchValue({
      productName: product.productName,
      sizeOrWeight: product.sizeOrWeight,
      categoryId: product.categoryId,
      brand: product.brand,
      productCode: product.productCode,
      sku: product.sku,
      purchasePrice: product.purchasePrice,
      mrp: product.mrp,
      sellingPrice: product.sellingPrice,
      stockQuantity: product.currentStock,
      minimumStockLevel: product.minimumStockLevel,
      unit: product.unit || 'Piece',
      imageUrl: product.primaryImageUrl || '',
      description: product.description || ''
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.editingProduct = null;
  }

  onFileSelected(event: any): void {
    const file = event?.target?.files?.[0];
    if (!file) return;
    this.uploadingImage = true;
    this.apiService.uploadProductImage(file).subscribe({
      next: (res) => {
        this.form.patchValue({ imageUrl: res.imageUrl });
        this.uploadingImage = false;
      },
      error: (err) => {
        this.modalError = err.error?.message || 'Image upload failed.';
        this.uploadingImage = false;
      }
    });
  }

  saveProduct(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    if (v.sellingPrice > v.mrp) {
      this.modalError = 'Selling Price cannot exceed MRP.';
      return;
    }

    this.saving = true;
    this.modalError = '';
    const imageUrls = v.imageUrl ? [v.imageUrl] : [];

    if (this.editingProduct) {
      const dto = {
        productId: this.editingProduct.productId,
        productName: v.productName,
        categoryId: v.categoryId,
        brand: v.brand,
        sizeOrWeight: v.sizeOrWeight,
        description: v.description,
        purchasePrice: Number(v.purchasePrice),
        mrp: Number(v.mrp),
        sellingPrice: Number(v.sellingPrice),
        currentStock: Number(v.stockQuantity),
        minimumStockLevel: Number(v.minimumStockLevel),
        unit: v.unit,
        gstRate: 0,
        isActive: true,
        imageUrls
      };
      this.apiService.updateProduct(this.editingProduct.productId, dto).subscribe({
        next: () => {
          this.saving = false;
          this.closeModal();
          this.showFeedback(`Product "${v.productName}" updated in database.`);
          this.loadProducts();
        },
        error: (err) => {
          this.saving = false;
          this.modalError = err.error?.message || 'Failed to update product.';
        }
      });
    } else {
      const dto = {
        productName: v.productName,
        productCode: v.productCode || null,
        sku: v.sku || null,
        categoryId: v.categoryId,
        brand: v.brand,
        sizeOrWeight: v.sizeOrWeight,
        description: v.description,
        purchasePrice: Number(v.purchasePrice),
        mrp: Number(v.mrp),
        sellingPrice: Number(v.sellingPrice),
        initialStock: Number(v.stockQuantity),
        minimumStockLevel: Number(v.minimumStockLevel),
        unit: v.unit,
        gstRate: 0,
        imageUrls
      };
      this.apiService.createProduct(dto).subscribe({
        next: (created) => {
          this.saving = false;
          this.closeModal();
          this.showFeedback(`Product "${created.productName}" (${created.productCode}) saved to database.`);
          this.loadProducts();
        },
        error: (err) => {
          this.saving = false;
          this.modalError = err.error?.message || 'Failed to create product.';
        }
      });
    }
  }

  askDeleteProduct(product: any): void {
    this.deleteTarget = product;
  }

  confirmDeleteProduct(): void {
    if (!this.deleteTarget) return;
    this.deleting = true;
    const name = this.deleteTarget.productName;
    this.apiService.deleteProduct(this.deleteTarget.productId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.showFeedback(`Product "${name}" deleted safely.`);
        this.loadProducts();
      },
      error: (err) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.showFeedback(err.error?.message || 'Failed to delete product.', true);
      }
    });
  }

  trackById(_: number, item: any): string {
    return item.productId;
  }

  private showFeedback(msg: string, isError = false): void {
    this.feedback = msg;
    this.feedbackError = isError;
  }
}
