import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="categories">
      <div class="page-header">
        <div>
          <h1>Category Management</h1>
          <p class="subtitle">Add, edit, or safely remove retail product categories</p>
        </div>
        <button (click)="openAddCategoryModal()" class="btn btn-primary" type="button">+ Add Category</button>
      </div>

      <div *ngIf="feedback" class="alert" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <div class="table-responsive" *ngIf="categories">
        <table>
          <thead>
            <tr>
              <th>Category Name</th>
              <th>Description</th>
              <th>Status</th>
              <th>Created On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let category of categories; trackBy: trackById">
              <td><strong>{{ category.categoryName }}</strong></td>
              <td>{{ category.description || '-' }}</td>
              <td>
                <span class="badge" [class.badge-success]="category.isActive" [class.badge-danger]="!category.isActive">
                  {{ category.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>{{ category.createdAt | date: 'dd/MM/yyyy' }}</td>
              <td>
                <div class="actions">
                  <button (click)="editCategory(category)" class="btn btn-sm btn-secondary" type="button">Edit</button>
                  <button (click)="askDeleteCategory(category)" class="btn btn-sm btn-danger" type="button">Delete</button>
                </div>
              </td>
            </tr>
            <tr *ngIf="categories.length === 0">
              <td colspan="5" class="empty-cell">No categories found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Add / Edit Modal -->
      <div class="modal-backdrop" *ngIf="showAddModal">
        <div class="modal-dialog" style="max-width: 480px;">
          <div class="modal-header">
            <h2>{{ editingCategory ? 'Edit Category' : 'Add New Category' }}</h2>
            <button (click)="closeModal()" class="close-btn" type="button">×</button>
          </div>

          <form [formGroup]="categoryForm" (ngSubmit)="saveCategory()" class="modal-body">
            <div *ngIf="modalError" class="alert alert-error">{{ modalError }}</div>

            <div class="form-group">
              <label>Category Name *</label>
              <input type="text" formControlName="categoryName" placeholder="e.g. Cooking Oil" />
            </div>

            <div class="form-group">
              <label>Description</label>
              <textarea formControlName="description" rows="3" placeholder="Category description"></textarea>
            </div>

            <div class="modal-footer" style="margin: 16px -20px -20px;">
              <button type="button" (click)="closeModal()" class="btn btn-outline">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="categoryForm.invalid || saving">
                {{ saving ? 'Saving...' : (editingCategory ? 'Update Category' : 'Create Category') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div class="modal-backdrop" *ngIf="deleteTarget">
        <div class="modal-dialog" style="max-width: 440px;">
          <div class="modal-header">
            <h2>Delete Category</h2>
            <button (click)="deleteTarget = null" class="close-btn" type="button">×</button>
          </div>
          <div class="modal-body">
            <p>Are you sure you want to remove category <strong>{{ deleteTarget.categoryName }}</strong>?</p>
            <p class="mt-1" style="font-size: 12.5px;">Existing products and historical billing records linked to this category will be safely preserved.</p>
          </div>
          <div class="modal-footer">
            <button type="button" (click)="deleteTarget = null" class="btn btn-outline">Cancel</button>
            <button type="button" (click)="confirmDeleteCategory()" class="btn btn-danger" [disabled]="deleting">
              {{ deleting ? 'Deleting...' : 'Confirm Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .categories { max-width: 1100px; margin: 0 auto; }
    .actions { display: flex; gap: 6px; }
    .empty-cell { text-align: center; padding: 32px; color: var(--text-muted); }
  `]
})
export class CategoriesComponent implements OnInit {
  categories: any[] | null = null;
  categoryForm: FormGroup;
  showAddModal = false;
  editingCategory: any = null;
  deleteTarget: any = null;
  saving = false;
  deleting = false;
  modalError = '';
  feedback = '';
  feedbackError = false;

  constructor(private apiService: ApiService, private fb: FormBuilder) {
    this.categoryForm = this.fb.group({
      categoryName: ['', Validators.required],
      description: [''],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.apiService.getAllCategories().subscribe({
      next: (data) => this.categories = data || [],
      error: () => this.showFeedback('Error loading categories', true)
    });
  }

  openAddCategoryModal(): void {
    this.editingCategory = null;
    this.modalError = '';
    this.categoryForm.reset({ categoryName: '', description: '', isActive: true });
    this.showAddModal = true;
  }

  editCategory(category: any): void {
    this.editingCategory = category;
    this.modalError = '';
    this.categoryForm.patchValue({
      categoryName: category.categoryName,
      description: category.description || '',
      isActive: category.isActive ?? true
    });
    this.showAddModal = true;
  }

  closeModal(): void {
    this.showAddModal = false;
    this.editingCategory = null;
    this.modalError = '';
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) return;
    this.saving = true;
    this.modalError = '';
    const data = this.categoryForm.value;

    if (this.editingCategory) {
      this.apiService.updateCategory(this.editingCategory.categoryId, {
        categoryId: this.editingCategory.categoryId,
        categoryName: data.categoryName,
        description: data.description,
        isActive: data.isActive ?? true
      }).subscribe({
        next: () => {
          this.saving = false;
          this.showFeedback(`Category "${data.categoryName}" updated in database.`);
          this.closeModal();
          this.loadCategories();
        },
        error: (err) => {
          this.saving = false;
          this.modalError = err.error?.message || 'Error updating category.';
        }
      });
    } else {
      this.apiService.createCategory(data).subscribe({
        next: () => {
          this.saving = false;
          this.showFeedback(`Category "${data.categoryName}" created in database.`);
          this.closeModal();
          this.loadCategories();
        },
        error: (err) => {
          this.saving = false;
          this.modalError = err.error?.message || 'Error creating category.';
        }
      });
    }
  }

  askDeleteCategory(category: any): void {
    this.deleteTarget = category;
  }

  confirmDeleteCategory(): void {
    if (!this.deleteTarget) return;
    this.deleting = true;
    const name = this.deleteTarget.categoryName;
    this.apiService.deleteCategory(this.deleteTarget.categoryId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.showFeedback(`Category "${name}" removed safely.`);
        this.loadCategories();
      },
      error: (err) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.showFeedback(err.error?.message || 'Failed to delete category.', true);
      }
    });
  }

  trackById(_: number, item: any): string {
    return item.categoryId;
  }

  private showFeedback(msg: string, isError = false): void {
    this.feedback = msg;
    this.feedbackError = isError;
  }
}
