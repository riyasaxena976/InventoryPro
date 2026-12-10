import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';

@Component({
  selector: 'app-manager-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet, SidebarComponent, NavbarComponent],
  template: `
    <div class="layout-container">
      <app-sidebar [role]="'Manager'"></app-sidebar>
      <div class="layout-main">
        <app-navbar></app-navbar>
        <main class="layout-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .layout-container {
      display: grid;
      grid-template-columns: 265px 1fr;
      min-height: 100vh;
      background: var(--bg-page);

      @media (max-width: 960px) {
        grid-template-columns: 1fr;
      }
    }

    .layout-main {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .layout-content {
      flex: 1;
      padding: 24px;
      min-width: 0;

      @media (max-width: 640px) {
        padding: 16px 12px;
      }
    }
  `]
})
export class ManagerLayoutComponent {}
