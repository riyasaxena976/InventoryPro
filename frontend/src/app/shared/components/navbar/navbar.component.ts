import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { AuthService, User } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { LayoutService } from '../../../core/services/layout.service';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav class="navbar no-print">
      <div class="navbar-left">
        <button class="menu-toggle" type="button" (click)="toggleSidebar()" aria-label="Toggle Menu">
          ☰
        </button>
        <div class="brand-pill">
          <span class="role-chip">{{ roleLabel }} Portal</span>
        </div>
      </div>

      <div class="navbar-right">
        <button
          class="theme-toggle-btn"
          type="button"
          (click)="toggleTheme()"
          [title]="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
        >
          <span class="theme-icon">{{ isDark ? '☀️' : '🌙' }}</span>
          <span class="theme-label">{{ isDark ? 'Light' : 'Dark' }}</span>
        </button>

        <div class="user-display">
          <span class="avatar">{{ initials }}</span>
          <span class="user-name">{{ displayName }}</span>
        </div>
      </div>
    </nav>
  `,
  styles: [`
    .navbar {
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-color);
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      position: sticky;
      top: 0;
      z-index: 900;
      box-shadow: var(--shadow-sm);
    }

    .navbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .menu-toggle {
      display: none;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 8px;
      border: 1px solid var(--border-color);
      background: var(--bg-surface-alt);
      color: var(--text-heading);
      font-size: 20px;
      cursor: pointer;

      @media (max-width: 960px) {
        display: inline-flex;
      }
    }

    .role-chip {
      display: inline-flex;
      align-items: center;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--light-blue);
      color: var(--primary-blue);
      font-weight: 600;
      font-size: 12.5px;
      white-space: nowrap;
    }

    .navbar-right {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .theme-toggle-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      border-radius: 8px;
      border: 1px solid var(--border-color);
      background: var(--bg-surface-alt);
      color: var(--text-main);
      font-family: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: var(--primary-blue);
        background: var(--bg-hover);
      }

      .theme-label {
        @media (max-width: 480px) {
          display: none;
        }
      }
    }

    .user-display {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 5px 10px;
      border-radius: 10px;

      .avatar {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: var(--navy-800);
        color: #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 13px;
        flex-shrink: 0;
      }

      .user-name {
        font-weight: 600;
        font-size: 13.5px;
        color: var(--text-heading);
        white-space: nowrap;
      }
    }
  `]
})
export class NavbarComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  configuredAdminName = '';
  isDark = false;
  private subs: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private themeService: ThemeService,
    private layoutService: LayoutService,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.isDark = this.themeService.isDark;

    this.subs.push(
      this.themeService.theme$.subscribe(t => {
        this.isDark = t === 'dark';
      }),
      this.apiService.adminDisplayName$.subscribe(name => {
        this.configuredAdminName = name || '';
      })
    );

    if (this.currentUser?.role === 'Admin' && !this.configuredAdminName) {
      this.apiService.getSettings().subscribe();
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  get roleLabel(): string {
    if (!this.currentUser) return 'User';
    return this.currentUser.role === 'Staff' ? 'Billing Staff' : this.currentUser.role;
  }

  get displayName(): string {
    if (!this.currentUser) return '';
    if (this.currentUser.role === 'Admin') {
      return this.configuredAdminName || this.currentUser.fullName || 'System Administrator';
    }
    return this.currentUser.fullName;
  }

  get initials(): string {
    const name = this.displayName || 'U';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0].toUpperCase())
      .join('');
  }

  toggleSidebar(): void {
    this.layoutService.toggleSidebar();
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
