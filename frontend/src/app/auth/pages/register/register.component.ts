import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  loading = false;
  submitted = false;
  error = '';
  success = false;
  successMessage = '';
  generatedCode = '';
  registeredRole = '';
  showPassword = false;
  showConfirmPassword = false;
  isDark = false;

  staffDesignations = [
    'Billing Staff',
    'POS Cashier',
    'Sales Counter Staff'
  ];

  managerDepartments = [
    'Store Operations',
    'Inventory & Procurement',
    'Category Management',
    'Warehouse & Stock'
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private themeService: ThemeService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.createForm();
  }

  ngOnInit(): void {
    this.isDark = this.themeService.isDark;
    this.themeService.theme$.subscribe(t => this.isDark = t === 'dark');

    const roleParam = this.route.snapshot.queryParamMap.get('role');
    if (roleParam === 'Manager' || roleParam === 'Staff') {
      this.registerForm.patchValue({ role: roleParam });
      this.onRoleChange(roleParam);
    }
  }

  createForm(): void {
    this.registerForm = this.fb.group({
      role: ['Staff', [Validators.required]],
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      mobileNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      email: ['', [Validators.required, Validators.email]],
      username: ['', [Validators.required, Validators.minLength(4)]],
      address: ['', [Validators.required]],
      departmentOrDesignation: ['Billing Staff', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  onRoleChange(role: string): void {
    const defaultDept = role === 'Manager' ? 'Store Operations' : 'Billing Staff';
    this.registerForm.patchValue({ role, departmentOrDesignation: defaultDept });
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  passwordMatchValidator(group: FormGroup): { [key: string]: any } | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    if (password && confirmPassword && password !== confirmPassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  togglePasswordVisibility(field: string): void {
    if (field === 'password') {
      this.showPassword = !this.showPassword;
    } else {
      this.showConfirmPassword = !this.showConfirmPassword;
    }
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';

    if (this.registerForm.invalid) {
      return;
    }

    this.loading = true;

    this.authService.registerUser(this.registerForm.value).subscribe({
      next: (response) => {
        if (response.success) {
          this.success = true;
          this.successMessage = response.message;
          this.generatedCode = response.managerId || response.staffId || '';
          this.registeredRole = response.role || this.registerForm.value.role;
          this.registerForm.reset();
          this.submitted = false;
        } else {
          this.error = response.message;
        }
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Registration failed. Please try again.';
        this.loading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/login']);
  }
}
