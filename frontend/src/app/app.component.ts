import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `<router-outlet></router-outlet>`,
  styles: []
})
export class AppComponent {
  title = 'InventoryPro';

  constructor(private themeService: ThemeService) {
    // Ensure saved light/dark theme is applied immediately on boot
    this.themeService.setTheme(this.themeService.currentTheme);
  }
}
