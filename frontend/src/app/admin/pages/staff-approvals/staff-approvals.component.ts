import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-staff-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="user-approvals">
      <div class="page-header">
        <div>
          <h1>User Management &amp; Registration Approvals</h1>
          <p class="subtitle">Review, approve, reject, and manage both Manager and Billing Staff accounts</p>
        </div>
        <button class="btn btn-secondary" (click)="loadAllUsers()">↻ Refresh</button>
      </div>

      <div *ngIf="feedback" class="alert" [class.alert-success]="!feedbackError" [class.alert-error]="feedbackError">
        {{ feedback }}
      </div>

      <div class="controls-bar">
        <div class="tabs">
          <button
            *ngFor="let tab of tabs"
            [class.active]="activeTab === tab.id"
            (click)="activeTab = tab.id"
            class="tab-btn"
            type="button">
            {{ tab.label }}
            <span class="count-pill">{{ getTabCount(tab.id) }}</span>
          </button>
        </div>

        <div class="role-filter">
          <label>Role:</label>
          <select [(ngModel)]="roleFilter">
            <option value="All">All Roles</option>
            <option value="Manager">Manager</option>
            <option value="Staff">Billing Staff</option>
          </select>
        </div>
      </div>

      <div class="table-responsive" *ngIf="!loading">
        <table>
          <thead>
            <tr>
              <th>User ID</th>
              <th>User Name</th>
              <th>Email</th>
              <th>Mobile Number</th>
              <th>Requested Role</th>
              <th>Dept / Designation</th>
              <th>Registration Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let user of filteredUsers">
              <td><strong>{{ user.staffId }}</strong></td>
              <td>{{ user.fullName }}</td>
              <td>{{ user.email }}</td>
              <td>{{ user.mobileNumber }}</td>
              <td>
                <span class="badge" [class.badge-manager]="user.role === 'Manager'" [class.badge-staff]="user.role === 'Staff'">
                  {{ user.role === 'Staff' ? 'Billing Staff' : user.role }}
                </span>
              </td>
              <td>{{ user.designation || '-' }}</td>
              <td>{{ user.registrationDate | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td>
                <span class="badge" [ngClass]="'badge-' + getEffectiveStatus(user).toLowerCase()">
                  {{ getEffectiveStatus(user) }}
                </span>
              </td>
              <td>
                <div class="actions">
                  <button
                    *ngIf="user.approvalStatus === 'Pending'"
                    (click)="approveUser(user)"
                    class="btn btn-sm btn-success"
                    type="button">
                    ✓ Approve
                  </button>
                  <button
                    *ngIf="user.approvalStatus === 'Pending'"
                    (click)="openRejectModal(user)"
                    class="btn btn-sm btn-danger"
                    type="button">
                    ✕ Reject
                  </button>
                  <button
                    *ngIf="user.approvalStatus === 'Approved' && user.isActive"
                    (click)="deactivateUser(user)"
                    class="btn btn-sm btn-warning"
                    type="button">
                    Deactivate
                  </button>
                  <button
                    *ngIf="user.approvalStatus === 'Approved' && !user.isActive"
                    (click)="reactivateUser(user)"
                    class="btn btn-sm btn-primary"
                    type="button">
                    Reactivate
                  </button>
                </div>
              </td>
            </tr>
            <tr *ngIf="filteredUsers.length === 0">
              <td colspan="9" class="empty-cell">No {{ activeTab }} registration requests found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card text-center" *ngIf="loading">
        <span class="spinner"></span> Loading user registrations...
      </div>

      <!-- Reject Modal -->
      <div class="modal-backdrop" *ngIf="rejectTarget">
        <div class="modal-dialog" style="max-width: 460px;">
          <div class="modal-header">
            <h2>Reject {{ rejectTarget.role }} Request</h2>
            <button type="button" class="close-btn" (click)="rejectTarget = null">×</button>
          </div>
          <div class="modal-body">
            <p class="mb-2">Reject registration for <strong>{{ rejectTarget.fullName }}</strong> ({{ rejectTarget.email }})?</p>
            <div class="form-group">
              <label>Rejection Reason</label>
              <textarea rows="3" [(ngModel)]="rejectionReason" placeholder="Enter reason for rejection"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" (click)="rejectTarget = null">Cancel</button>
            <button type="button" class="btn btn-danger" (click)="confirmReject()">Confirm Reject</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .user-approvals { max-width: 1320px; margin: 0 auto; }
    .controls-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
      border-bottom: 2px solid var(--border-color);
      padding-bottom: 4px;
    }
    .tabs { display: flex; flex-wrap: wrap; gap: 8px; }
    .tab-btn {
      padding: 10px 16px;
      background: none;
      border: none;
      border-bottom: 3px solid transparent;
      cursor: pointer;
      color: var(--text-muted);
      font-family: inherit;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      &.active {
        color: var(--primary-blue);
        border-bottom-color: var(--primary-blue);
      }
    }
    .count-pill {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--light-blue);
      color: var(--primary-blue);
      font-size: 11px;
    }
    .role-filter {
      display: flex;
      align-items: center;
      gap: 8px;
      label { font-weight: 600; font-size: 13px; color: var(--text-heading); }
      select {
        padding: 7px 12px;
        border: 1px solid var(--border-color);
        border-radius: 8px;
        background: var(--bg-surface);
        color: var(--text-main);
        font-family: inherit;
      }
    }
    .actions { display: flex; gap: 6px; flex-wrap: nowrap; }
    .empty-cell { text-align: center; padding: 36px; color: var(--text-muted); }
  `]
})
export class StaffApprovalsComponent implements OnInit {
  allUsers: any[] = [];
  activeTab: 'Pending' | 'Approved' | 'Rejected' = 'Pending';
  roleFilter: 'All' | 'Manager' | 'Staff' = 'All';
  loading = true;
  feedback = '';
  feedbackError = false;

  rejectTarget: any = null;
  rejectionReason = '';

  tabs: { id: 'Pending' | 'Approved' | 'Rejected'; label: string }[] = [
    { id: 'Pending', label: 'Pending Approvals' },
    { id: 'Approved', label: 'Approved Users' },
    { id: 'Rejected', label: 'Rejected Requests' }
  ];

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadAllUsers();
  }

  loadAllUsers(): void {
    this.loading = true;
    this.apiService.getAllRegistrations().subscribe({
      next: (data) => {
        this.allUsers = data || [];
        this.loading = false;
      },
      error: (err) => {
        this.showFeedback(err.error?.message || 'Failed to load user registrations', true);
        this.loading = false;
      }
    });
  }

  get filteredUsers(): any[] {
    return this.allUsers.filter(u => {
      const statusMatch = u.approvalStatus === this.activeTab;
      const roleMatch = this.roleFilter === 'All' || u.role === this.roleFilter;
      return statusMatch && roleMatch;
    });
  }

  getTabCount(status: string): number {
    return this.allUsers.filter(u => u.approvalStatus === status && (this.roleFilter === 'All' || u.role === this.roleFilter)).length;
  }

  getEffectiveStatus(user: any): string {
    if (user.approvalStatus === 'Approved' && !user.isActive) return 'Inactive';
    return user.approvalStatus;
  }

  approveUser(user: any): void {
    this.apiService.approveStaff(user.staffDetailId).subscribe({
      next: () => {
        this.showFeedback(`${user.role} "${user.fullName}" approved! They can now log in.`);
        this.loadAllUsers();
      },
      error: (err) => this.showFeedback(err.error?.message || 'Failed to approve user', true)
    });
  }

  openRejectModal(user: any): void {
    this.rejectTarget = user;
    this.rejectionReason = '';
  }

  confirmReject(): void {
    if (!this.rejectTarget) return;
    const reason = this.rejectionReason.trim() || 'Rejected by Administrator';
    this.apiService.rejectStaff(this.rejectTarget.staffDetailId, reason).subscribe({
      next: () => {
        this.showFeedback(`Registration for "${this.rejectTarget.fullName}" rejected.`);
        this.rejectTarget = null;
        this.loadAllUsers();
      },
      error: (err) => this.showFeedback(err.error?.message || 'Failed to reject user', true)
    });
  }

  deactivateUser(user: any): void {
    this.apiService.deactivateStaff(user.staffDetailId).subscribe({
      next: () => {
        this.showFeedback(`${user.fullName} deactivated.`);
        this.loadAllUsers();
      },
      error: (err) => this.showFeedback(err.error?.message || 'Error deactivating user', true)
    });
  }

  reactivateUser(user: any): void {
    this.apiService.reactivateStaff(user.staffDetailId).subscribe({
      next: () => {
        this.showFeedback(`${user.fullName} reactivated.`);
        this.loadAllUsers();
      },
      error: (err) => this.showFeedback(err.error?.message || 'Error reactivating user', true)
    });
  }

  private showFeedback(msg: string, isError = false): void {
    this.feedback = msg;
    this.feedbackError = isError;
  }
}
