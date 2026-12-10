import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-admin-discounts',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="discounts-page">
      <div class="page-header">
        <div>
          <h1>Discount &amp; Festival Offer Management</h1>
          <p class="subtitle">Create and control store-wide, category, or product-specific discounts</p>
        </div>
        <button class="btn btn-primary" type="button" (click)="openModal()">+ Create Discount</button>
      </div>

      <div *ngIf="feedback" class="alert" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <div class="table-responsive" *ngIf="!loading">
        <table>
          <thead>
            <tr>
              <th>Offer Name</th>
              <th>Type &amp; Value</th>
              <th>Scope</th>
              <th>Validity Window</th>
              <th>Min Bill / Max Cap</th>
              <th>Usage</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let d of discounts">
              <td>
                <strong>{{ d.offerName }}</strong>
                <div class="muted-sub">{{ d.description }}</div>
              </td>
              <td>
                <span class="badge badge-info">
                  {{ d.discountType === 'Percentage' ? d.discountValue + '%' : '₹' + d.discountValue }}
                </span>
              </td>
              <td>
                <div>{{ formatScope(d.discountScope) }}</div>
                <small class="muted-sub" *ngIf="d.categoryNames?.length">{{ d.categoryNames.join(', ') }}</small>
                <small class="muted-sub" *ngIf="d.productNames?.length">{{ d.productNames.length }} products</small>
              </td>
              <td>
                <div>{{ d.startDate | date: 'dd/MM/yyyy' }} - {{ d.endDate | date: 'dd/MM/yyyy' }}</div>
              </td>
              <td>
                <div>Min: {{ d.minimumBillAmount ? ('₹' + d.minimumBillAmount) : 'None' }}</div>
                <small class="muted-sub">Cap: {{ d.maximumDiscount ? ('₹' + d.maximumDiscount) : 'No cap' }}</small>
              </td>
              <td>{{ d.usedCount }} {{ d.usageLimit ? '/ ' + d.usageLimit : '' }}</td>
              <td>
                <span class="badge" [ngClass]="'badge-' + d.status.toLowerCase()">
                  {{ d.status }}
                </span>
              </td>
              <td>
                <div class="actions">
                  <button class="btn btn-sm btn-secondary" type="button" (click)="editDiscount(d)">Edit</button>
                  <button class="btn btn-sm btn-outline" type="button" (click)="toggleStatus(d)">
                    {{ d.isActive ? 'Disable' : 'Enable' }}
                  </button>
                  <button class="btn btn-sm btn-danger" type="button" (click)="deleteDiscount(d)">Delete</button>
                </div>
              </td>
            </tr>
            <tr *ngIf="discounts.length === 0">
              <td colspan="8" class="empty-cell">No discounts configured yet.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Create / Edit Modal -->
      <div class="modal-backdrop" *ngIf="showModal">
        <div class="modal-dialog">
          <div class="modal-header">
            <h2>{{ editingId ? 'Edit Discount Offer' : 'Create Discount / Festival Offer' }}</h2>
            <button type="button" class="close-btn" (click)="closeModal()">×</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="saveDiscount()" class="modal-body">
            <div class="grid-2">
              <div class="form-group">
                <label>Offer Name *</label>
                <input type="text" formControlName="offerName" placeholder="e.g. Diwali Mega Sale" />
              </div>
              <div class="form-group">
                <label>Discount Scope *</label>
                <select formControlName="discountScope">
                  <option value="EntireBill">Total Bill / Festival Sale</option>
                  <option value="SelectedCategories">Selected Categories</option>
                  <option value="SelectedProducts">Selected Products</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label>Discount Type *</label>
                <select formControlName="discountType">
                  <option value="Percentage">Percentage (%)</option>
                  <option value="FixedAmount">Fixed Amount (₹)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Discount Value *</label>
                <input type="number" step="0.01" formControlName="discountValue" />
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label>Start Date *</label>
                <input type="date" formControlName="startDate" />
              </div>
              <div class="form-group">
                <label>End Date *</label>
                <input type="date" formControlName="endDate" />
              </div>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label>Minimum Bill Amount (₹)</label>
                <input type="number" formControlName="minimumBillAmount" placeholder="Optional" />
              </div>
              <div class="form-group">
                <label>Maximum Discount Cap (₹)</label>
                <input type="number" formControlName="maximumDiscount" placeholder="Optional" />
              </div>
            </div>

            <!-- Selected Categories -->
            <div class="form-group" *ngIf="form.get('discountScope')?.value === 'SelectedCategories'">
              <label>Applicable Categories</label>
              <div class="multi-check-grid">
                <label *ngFor="let c of categories" class="check-item">
                  <input type="checkbox" [checked]="selectedCategoryIds.includes(c.categoryId)" (change)="toggleCategory(c.categoryId)" />
                  <span>{{ c.categoryName }}</span>
                </label>
              </div>
            </div>

            <!-- Selected Products -->
            <div class="form-group" *ngIf="form.get('discountScope')?.value === 'SelectedProducts'">
              <label>Applicable Products ({{ selectedProductIds.length }} selected)</label>
              <input type="text" [(ngModel)]="productSearch" [ngModelOptions]="{standalone: true}" placeholder="Filter products..." class="mb-1" />
              <div class="multi-check-grid">
                <label *ngFor="let p of filteredProducts" class="check-item">
                  <input type="checkbox" [checked]="selectedProductIds.includes(p.productId)" (change)="toggleProduct(p.productId)" />
                  <span>{{ p.productCode }} - {{ p.productName }} (₹{{ p.sellingPrice }})</span>
                </label>
              </div>
            </div>

            <div class="form-group">
              <label>Description</label>
              <textarea rows="2" formControlName="description" placeholder="Offer details shown to billing staff"></textarea>
            </div>

            <label class="check-item">
              <input type="checkbox" formControlName="isActive" />
              <span>Active</span>
            </label>

            <div class="modal-footer" style="margin: 16px -20px -20px;">
              <button type="button" class="btn btn-outline" (click)="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid">
                {{ editingId ? 'Update Offer' : 'Create Offer' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .discounts-page { max-width: 1320px; margin: 0 auto; }
    .muted-sub { font-size: 12px; color: var(--text-muted); display: block; }
    .actions { display: flex; gap: 6px; flex-wrap: nowrap; }
    .empty-cell { text-align: center; padding: 36px; color: var(--text-muted); }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      @media (max-width: 600px) { grid-template-columns: 1fr; }
    }
    .multi-check-grid {
      max-height: 170px;
      overflow-y: auto;
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 10px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 8px;
      background: var(--bg-surface-alt);
    }
    .check-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      cursor: pointer;
      input { width: auto; }
    }
  `]
})
export class AdminDiscountsComponent implements OnInit {
  discounts: any[] = [];
  categories: any[] = [];
  products: any[] = [];
  loading = true;
  showModal = false;
  editingId: string | null = null;
  selectedCategoryIds: string[] = [];
  selectedProductIds: string[] = [];
  productSearch = '';
  feedback = '';
  feedbackError = false;
  form: FormGroup;

  constructor(private apiService: ApiService, private fb: FormBuilder) {
    const today = new Date().toISOString().substring(0, 10);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10);
    this.form = this.fb.group({
      offerName: ['', Validators.required],
      description: [''],
      discountType: ['Percentage', Validators.required],
      discountValue: [10, [Validators.required, Validators.min(0.01)]],
      discountScope: ['EntireBill', Validators.required],
      minimumBillAmount: [null],
      maximumDiscount: [null],
      startDate: [today, Validators.required],
      endDate: [nextMonth, Validators.required],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.apiService.getAllDiscounts().subscribe({
      next: (data) => {
        this.discounts = data || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
    this.apiService.getAllCategories().subscribe(cats => this.categories = cats || []);
    this.apiService.getAllProducts().subscribe(prods => this.products = prods || []);
  }

  get filteredProducts(): any[] {
    const q = this.productSearch.trim().toLowerCase();
    if (!q) return this.products.slice(0, 60);
    return this.products.filter(p =>
      p.productName.toLowerCase().includes(q) ||
      p.productCode.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q)
    ).slice(0, 60);
  }

  formatScope(scope: string): string {
    if (scope === 'EntireBill') return 'Total Bill / Festival';
    if (scope === 'SelectedCategories') return 'Selected Categories';
    if (scope === 'SelectedProducts') return 'Selected Products';
    return scope;
  }

  openModal(): void {
    this.editingId = null;
    this.selectedCategoryIds = [];
    this.selectedProductIds = [];
    const today = new Date().toISOString().substring(0, 10);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10);
    this.form.reset({
      offerName: '',
      description: '',
      discountType: 'Percentage',
      discountValue: 10,
      discountScope: 'EntireBill',
      minimumBillAmount: null,
      maximumDiscount: null,
      startDate: today,
      endDate: nextMonth,
      isActive: true
    });
    this.showModal = true;
  }

  editDiscount(d: any): void {
    this.editingId = d.discountId;
    this.selectedCategoryIds = [...(d.categoryIds || [])];
    this.selectedProductIds = [...(d.productIds || [])];
    this.form.patchValue({
      offerName: d.offerName,
      description: d.description,
      discountType: d.discountType,
      discountValue: d.discountValue,
      discountScope: d.discountScope,
      minimumBillAmount: d.minimumBillAmount,
      maximumDiscount: d.maximumDiscount,
      startDate: d.startDate ? d.startDate.substring(0, 10) : '',
      endDate: d.endDate ? d.endDate.substring(0, 10) : '',
      isActive: d.isActive
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  toggleCategory(id: string): void {
    this.selectedCategoryIds = this.selectedCategoryIds.includes(id)
      ? this.selectedCategoryIds.filter(x => x !== id)
      : [...this.selectedCategoryIds, id];
  }

  toggleProduct(id: string): void {
    this.selectedProductIds = this.selectedProductIds.includes(id)
      ? this.selectedProductIds.filter(x => x !== id)
      : [...this.selectedProductIds, id];
  }

  saveDiscount(): void {
    if (this.form.invalid) return;
    const raw = this.form.value;
    const payload = {
      ...raw,
      startDate: new Date(raw.startDate).toISOString(),
      endDate: new Date(raw.endDate + 'T23:59:59Z').toISOString(),
      categoryIds: raw.discountScope === 'SelectedCategories' ? this.selectedCategoryIds : [],
      productIds: raw.discountScope === 'SelectedProducts' ? this.selectedProductIds : []
    };

    if (this.editingId) {
      this.apiService.updateDiscount(this.editingId, { ...payload, discountId: this.editingId }).subscribe({
        next: () => {
          this.showFeedback('Discount offer updated.');
          this.closeModal();
          this.loadData();
        },
        error: (err) => this.showFeedback(err.error?.message || 'Failed to update discount', true)
      });
    } else {
      this.apiService.createDiscount(payload).subscribe({
        next: () => {
          this.showFeedback('Discount offer created.');
          this.closeModal();
          this.loadData();
        },
        error: (err) => this.showFeedback(err.error?.message || 'Failed to create discount', true)
      });
    }
  }

  toggleStatus(d: any): void {
    this.apiService.toggleDiscount(d.discountId).subscribe({
      next: () => {
        this.showFeedback(`Discount "${d.offerName}" status updated.`);
        this.loadData();
      },
      error: () => this.showFeedback('Failed to toggle discount', true)
    });
  }

  deleteDiscount(d: any): void {
    if (!confirm(`Delete discount "${d.offerName}"?`)) return;
    this.apiService.deleteDiscount(d.discountId).subscribe({
      next: () => {
        this.showFeedback(`Discount "${d.offerName}" deleted.`);
        this.loadData();
      },
      error: () => this.showFeedback('Failed to delete discount', true)
    });
  }

  private showFeedback(msg: string, isError = false): void {
    this.feedback = msg;
    this.feedbackError = isError;
  }
}
