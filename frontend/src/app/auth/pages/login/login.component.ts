import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  selectedRole: string = '';
  loginForm!: FormGroup;
  loading = false;
  submitted = false;
  error = '';
  showPassword = false;
  isDark = false;

  roles = [
    { id: 'Admin', name: 'Admin', icon: '👨‍💼', desc: 'System & Approvals' },
    { id: 'Manager', name: 'Manager', icon: '👔', desc: 'Products & Stock' },
    { id: 'Staff', name: 'Billing Staff', icon: '🧾', desc: 'POS & Invoicing' }
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private themeService: ThemeService,
    private router: Router
  ) {
    this.createForm();
  }

  ngOnInit(): void {
    this.isDark = this.themeService.isDark;
    this.themeService.theme$.subscribe(t => this.isDark = t === 'dark');

    if (this.authService.isAuthenticated()) {
      const role = this.authService.getUserRole();
      this.navigateToDashboard(role);
    }
  }

  createForm(): void {
    this.loginForm = this.fb.group({
      identifier: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  selectRole(role: string): void {
    this.selectedRole = role;
    this.error = '';
    this.submitted = false;
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  fillDemoCredentials(): void {
    if (this.selectedRole === 'Manager') {
      this.loginForm.patchValue({
        identifier: 'manager@inventorypro.com',
        password: 'Manager@123'
      });
    } else if (this.selectedRole === 'Staff') {
      this.loginForm.patchValue({
        identifier: 'staff@inventorypro.com',
        password: 'Staff@123'
      });
    }
  }

  onSubmit(): void {
    this.submitted = true;

    if (!this.selectedRole) {
      this.error = 'Please select a role';
      return;
    }

    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    this.error = '';

    const { identifier, password } = this.loginForm.value;

    this.authService.login(identifier, password, this.selectedRole).subscribe({
      next: (response) => {
        if (response.success) {
          this.navigateToDashboard(this.selectedRole);
        } else {
          this.error = response.message;
          this.loading = false;
        }
      },
      error: (err) => {
        this.error = err.error?.message || 'Login failed. Please try again.';
        this.loading = false;
      }
    });
  }

  private navigateToDashboard(role: string): void {
    const dashboardRoute = `/${role.toLowerCase()}/dashboard`;
    this.router.navigate([dashboardRoute]);
  }
}
