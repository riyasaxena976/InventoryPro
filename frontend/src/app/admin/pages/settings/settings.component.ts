import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="settings-page">
      <div class="page-header">
        <div>
          <h1>Settings — Store Profile Management</h1>
          <p class="subtitle">Manage store profile, owner &amp; administrator details, GSTIN, and inventory defaults</p>
        </div>
      </div>

      <div *ngIf="feedback" class="alert" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <form [formGroup]="form" (ngSubmit)="save()" class="card settings-form" *ngIf="!loading">
        <h3 class="section-title">Store Profile Details</h3>

        <div class="grid-2">
          <div class="form-group">
            <label>Store Name *</label>
            <input type="text" formControlName="shopName" placeholder="Enter store name" />
          </div>
          <div class="form-group">
            <label>Store Owner Name *</label>
            <input type="text" formControlName="ownerName" placeholder="Enter owner full name" />
          </div>
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label>Administrator Name *</label>
            <input type="text" formControlName="administratorName" placeholder="System Administrator" />
          </div>
          <div class="form-group">
            <label>GST Number (GSTIN)</label>
            <input type="text" formControlName="gstin" placeholder="e.g. 27AABCU9603R1Z0" />
          </div>
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label>Mobile Number *</label>
            <input type="text" formControlName="contactNumber" placeholder="10-digit mobile number" />
          </div>
          <div class="form-group">
            <label>Email Address *</label>
            <input type="email" formControlName="email" placeholder="store@inventorypro.com" />
          </div>
        </div>

        <div class="form-group">
          <label>Store Address *</label>
          <textarea rows="2" formControlName="shopAddress" placeholder="Street, building, landmark"></textarea>
        </div>

        <div class="grid-3">
          <div class="form-group">
            <label>City *</label>
            <input type="text" formControlName="city" placeholder="City" />
          </div>
          <div class="form-group">
            <label>State *</label>
            <input type="text" formControlName="state" placeholder="State" />
          </div>
          <div class="form-group">
            <label>PIN Code *</label>
            <input type="text" formControlName="pinCode" placeholder="6-digit PIN" />
          </div>
        </div>

        <h3 class="section-title mt-2">Payment &amp; Inventory Preferences</h3>
        <div class="grid-2">
          <div class="form-group">
            <label>UPI Merchant ID (for Billing QR)</label>
            <input type="text" formControlName="upiMerchantId" placeholder="e.g. inventorypro@icici" />
          </div>
          <div class="form-group">
            <label>Default Low Stock Threshold</label>
            <input type="number" formControlName="lowStockAlertThreshold" />
          </div>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving">
            {{ saving ? 'Saving Store Profile...' : 'Save Store Profile' }}
          </button>
        </div>
      </form>

      <div class="card text-center" *ngIf="loading">
        <span class="spinner"></span> Loading store profile...
      </div>
    </div>
  `,
  styles: [`
    .settings-page { max-width: 920px; margin: 0 auto; }
    .section-title {
      font-size: 15px;
      color: var(--text-heading);
      padding-bottom: 8px;
      margin-bottom: 14px;
      border-bottom: 1px solid var(--border-color);
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      @media (max-width: 600px) { grid-template-columns: 1fr; }
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
      @media (max-width: 640px) { grid-template-columns: 1fr; }
    }
    .form-actions { display: flex; justify-content: flex-end; margin-top: 10px; }
  `]
})
export class SettingsComponent implements OnInit {
  form: FormGroup;
  loading = true;
  saving = false;
  feedback = '';
  feedbackError = false;

  constructor(private apiService: ApiService, private fb: FormBuilder) {
    this.form = this.fb.group({
      shopName: ['', Validators.required],
      ownerName: ['', Validators.required],
      administratorName: ['System Administrator', Validators.required],
      shopAddress: ['', Validators.required],
      city: ['', Validators.required],
      state: ['', Validators.required],
      pinCode: ['', Validators.required],
      contactNumber: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      gstin: [''],
      upiMerchantId: [''],
      lowStockAlertThreshold: [10]
    });
  }

  ngOnInit(): void {
    this.apiService.getSettings().subscribe({
      next: (s) => {
        if (s) {
          this.form.patchValue({
            shopName: s.shopName || '',
            ownerName: s.ownerName || '',
            administratorName: s.administratorName || 'System Administrator',
            shopAddress: s.shopAddress || '',
            city: s.city || '',
            state: s.state || '',
            pinCode: s.pinCode || '',
            contactNumber: s.contactNumber || '',
            email: s.email || '',
            gstin: s.gstin || '',
            upiMerchantId: s.upiMerchantId || '',
            lowStockAlertThreshold: s.lowStockAlertThreshold ?? 10
          });
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving = true;
    this.feedback = '';
    this.apiService.updateSettings(this.form.value).subscribe({
      next: (updated) => {
        this.form.patchValue(updated);
        this.feedback = 'Store profile saved to database successfully.';
        this.feedbackError = false;
        this.saving = false;
      },
      error: (err) => {
        this.feedback = err.error?.message || 'Failed to update store profile.';
        this.feedbackError = true;
        this.saving = false;
      }
    });
  }
}
