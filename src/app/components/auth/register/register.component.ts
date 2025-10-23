import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { AuthService } from '../../../services/auth.service';
import { RegisterRequest } from '../../../models/auth.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatAutocompleteModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  registerForm: FormGroup;
  isLoading = false;
  isImageLoading = false; // Add image loading state
  hidePassword = true;
  hideConfirmPassword = true;
  selectedImage: string | null = null;
  imagePreview: string | null = null;

  // Countries for autocomplete
  countries: string[] = [
    'Afghanistan', 'Albania', 'Algeria', 'Argentina', 'Armenia', 'Australia',
    'Austria', 'Bangladesh', 'Belgium', 'Brazil', 'Canada', 'China',
    'Croatia', 'Czech Republic', 'Denmark', 'Egypt', 'Finland', 'France',
    'Germany', 'Greece', 'India', 'Indonesia', 'Ireland', 'Italy',
    'Japan', 'Kenya', 'Malaysia', 'Mexico', 'Netherlands', 'New Zealand',
    'Nigeria', 'Norway', 'Pakistan', 'Philippines', 'Poland', 'Portugal',
    'Russia', 'Singapore', 'South Africa', 'South Korea', 'Spain', 'Sweden',
    'Switzerland', 'Thailand', 'Turkey', 'Ukraine', 'United Kingdom',
    'United States', 'Vietnam'
  ];
  filteredCountries!: Observable<string[]>;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s\-\(\)]{10,}$/)]],
      birthdate: ['', Validators.required],
      country: ['', Validators.required],
      website: ['', [Validators.pattern(/^https?:\/\/.+\..+/)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    });

    // Initialize filtered countries
    this.filteredCountries = this.registerForm.get('country')!.valueChanges.pipe(
      startWith(''),
      map(value => this._filterCountries(value || ''))
    );
  }

  private _filterCountries(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.countries.filter(country => 
      country.toLowerCase().includes(filterValue)
    );
  }

  onSubmit(): void {
    if (this.registerForm.valid && this.passwordsMatch()) {
      this.isLoading = true;
      
      const formValue = this.registerForm.value;
      
      // Convert object URL to base64 if we have a new image
      if (this.imagePreview && this.imagePreview.startsWith('blob:')) {
        const fileInput = document.getElementById('imageInput') as HTMLInputElement;
        const file = fileInput.files?.[0];
        
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            const base64Image = reader.result as string;
            this.submitRegistration(formValue, base64Image);
          };
          reader.onerror = () => {
            this.isLoading = false;
            this.snackBar.open('Error processing image', 'Close', { duration: 3000 });
          };
          reader.readAsDataURL(file);
        } else {
          this.submitRegistration(formValue, null);
        }
      } else {
        // No image or existing base64 image
        this.submitRegistration(formValue, this.selectedImage);
      }
    }
  }

  private submitRegistration(formValue: any, profileImage: string | null): void {
    const registerRequest: RegisterRequest = {
      firstName: formValue.firstName,
      lastName: formValue.lastName,
      username: formValue.username,
      email: formValue.email,
      phone: formValue.phone,
      birthdate: formValue.birthdate ? formValue.birthdate.toISOString().split('T')[0] : '',
      country: formValue.country,
      website: formValue.website || '',
      password: formValue.password,
      confirmPassword: formValue.confirmPassword,
      profileImage: profileImage || undefined
    };

    this.authService.register(registerRequest).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        if (response.success) {
          this.snackBar.open(response.message, 'Close', { duration: 5000 });
          // Redirect to email verification
          this.router.navigate(['/verify-email'], { 
            queryParams: { email: registerRequest.email } 
          });
        } else {
          this.snackBar.open(response.message, 'Close', { duration: 5000 });
        }
      },
      error: (error: any) => {
        this.isLoading = false;
        this.snackBar.open('An error occurred. Please try again.', 'Close', { duration: 5000 });
      }
    });
  }

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.snackBar.open('Please select a valid image file', 'Close', { duration: 3000 });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.snackBar.open('Image size should be less than 5MB', 'Close', { duration: 3000 });
        return;
      }

      this.isImageLoading = true; // Start loading
      
      try {
        // Clean up previous object URL if exists
        if (this.imagePreview && this.imagePreview.startsWith('blob:')) {
          URL.revokeObjectURL(this.imagePreview);
        }
        
        // Use URL.createObjectURL for instant preview (much faster than FileReader)
        this.imagePreview = URL.createObjectURL(file);
        this.selectedImage = this.imagePreview; // Keep reference for form submission
        this.isImageLoading = false; // Stop loading immediately
      } catch (error) {
        this.isImageLoading = false; // Stop loading on error
        this.snackBar.open('Error processing image file', 'Close', { duration: 3000 });
      }
    }
  }

  removeImage(): void {
    // Clean up object URL if it exists
    if (this.imagePreview && this.imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(this.imagePreview);
    }
    
    this.selectedImage = null;
    this.imagePreview = null;
    this.isImageLoading = false;
    
    // Clear the file input
    const fileInput = document.getElementById('imageInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  triggerFileInput(): void {
    const fileInput = document.getElementById('imageInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  getErrorMessage(field: string): string {
    const control = this.registerForm.get(field);
    if (control?.hasError('required')) {
      return `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
    }
    if (control?.hasError('email')) {
      return 'Please enter a valid email address';
    }
    if (control?.hasError('minlength')) {
      const requiredLength = control.errors?.['minlength']?.requiredLength;
      return `Must be at least ${requiredLength} characters long`;
    }
    if (control?.hasError('pattern') && field === 'phone') {
      return 'Please enter a valid phone number';
    }
    if (control?.hasError('pattern') && field === 'website') {
      return 'Please enter a valid URL (e.g., https://example.com)';
    }
    return '';
  }

  passwordsMatch(): boolean {
    const password = this.registerForm.get('password')?.value;
    const confirmPassword = this.registerForm.get('confirmPassword')?.value;
    return password === confirmPassword;
  }
}