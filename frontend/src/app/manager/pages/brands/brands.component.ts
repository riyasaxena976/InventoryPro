import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-brands',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="brands-page">
      <div class="page-header">
        <div>
          <h1>Brand Management</h1>
          <p class="subtitle">Manage retail brands across your inventory catalog</p>
        </div>
        <button class="btn btn-primary" type="button" (click)="openModal()">+ Add Brand</button>
      </div>

      <div *ngIf="feedback" class="alert" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <div class="filter-bar">
        <input type="text" [(ngModel)]="searchTerm" placeholder="Search brands..." class="search-grow" />
      </div>

      <div class="table-responsive" *ngIf="!loading">
        <table>
          <thead>
            <tr>
              <th>Brand Name</th>
              <th>Description</th>
              <th>Products</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let b of filteredBrands">
              <td><strong>{{ b.brandName }}</strong></td>
              <td>{{ b.description || '-' }}</td>
              <td><span class="badge badge-info">{{ b.productCount }} products</span></td>
              <td>
                <span class="badge" [class.badge-success]="b.isActive" [class.badge-danger]="!b.isActive">
                  {{ b.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>
                <div class="actions">
                  <button class="btn btn-sm btn-secondary" type="button" (click)="editBrand(b)">Edit</button>
                  <button class="btn btn-sm btn-danger" type="button" (click)="deleteBrand(b)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Modal -->
      <div class="modal-backdrop" *ngIf="showModal">
        <div class="modal-dialog" style="max-width: 460px;">
          <div class="modal-header">
            <h2>{{ editingBrand ? 'Edit Brand' : 'Add Brand' }}</h2>
            <button type="button" class="close-btn" (click)="closeModal()">×</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="saveBrand()" class="modal-body">
            <div class="form-group">
              <label>Brand Name *</label>
              <input type="text" formControlName="brandName" placeholder="e.g. Fortune, Amul, Dove" />
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea rows="2" formControlName="description"></textarea>
            </div>
            <div class="modal-footer" style="margin: 16px -20px -20px;">
              <button type="button" class="btn btn-outline" (click)="closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid">
                {{ editingBrand ? 'Update' : 'Create' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .brands-page { max-width: 1100px; margin: 0 auto; }
    .actions { display: flex; gap: 6px; }
  `]
})
export class BrandsComponent implements OnInit {
  brands: any[] = [];
  searchTerm = '';
  loading = true;
  showModal = false;
  editingBrand: any = null;
  feedback = '';
  feedbackError = false;
  form: FormGroup;

  constructor(private apiService: ApiService, private fb: FormBuilder) {
    this.form = this.fb.group({
      brandName: ['', Validators.required],
      description: [''],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.loadBrands();
  }

  loadBrands(): void {
    this.loading = true;
    this.apiService.getAllBrands().subscribe({
      next: (data) => {
        this.brands = data || [];
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  get filteredBrands(): any[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.brands.filter(b => !q || b.brandName.toLowerCase().includes(q));
  }

  openModal(): void {
    this.editingBrand = null;
    this.form.reset({ brandName: '', description: '', isActive: true });
    this.showModal = true;
  }

  editBrand(b: any): void {
    this.editingBrand = b;
    this.form.patchValue(b);
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveBrand(): void {
    if (this.form.invalid) return;
    const data = this.form.value;

    if (this.editingBrand) {
      this.apiService.updateBrand(this.editingBrand.brandId, { ...data, brandId: this.editingBrand.brandId }).subscribe({
        next: () => {
          this.showFeedback('Brand updated successfully.');
          this.closeModal();
          this.loadBrands();
        },
        error: (err) => this.showFeedback(err.error?.message || 'Error updating brand', true)
      });
    } else {
      this.apiService.createBrand(data).subscribe({
        next: () => {
          this.showFeedback('Brand created successfully.');
          this.closeModal();
          this.loadBrands();
        },
        error: (err) => this.showFeedback(err.error?.message || 'Error creating brand', true)
      });
    }
  }

  deleteBrand(b: any): void {
    if (!confirm(`Delete brand "${b.brandName}"?`)) return;
    this.apiService.deleteBrand(b.brandId).subscribe({
      next: () => {
        this.showFeedback('Brand deleted.');
        this.loadBrands();
      },
      error: (err) => this.showFeedback(err.error?.message || 'Cannot delete brand in use', true)
    });
  }

  private showFeedback(msg: string, isError = false): void {
    this.feedback = msg;
    this.feedbackError = isError;
  }
}
