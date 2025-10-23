import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { UserProfile } from '../../models/user.model';

@Component({
  selector: 'app-edit-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSnackBarModule,
    MatAutocompleteModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './edit-profile.component.html',
  styleUrls: ['./edit-profile.component.scss']
})
export class EditProfileComponent implements OnInit {
  editForm!: FormGroup;
  selectedFile: File | null = null;
  imagePreview: string | null = null;
  isLoading = false;
  isImageLoading = false; // Add image loading state
  currentUser: UserProfile | null = null;
  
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
    private userService: UserService,
    private snackBar: MatSnackBar,
    public dialogRef: MatDialogRef<EditProfileComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { user: UserProfile }
  ) {}

  ngOnInit(): void {
    this.currentUser = this.data.user;
    if (!this.currentUser) {
      this.dialogRef.close();
      return;
    }

    this.initializeForm();
    this.populateForm();
    
    // Initialize filtered countries
    this.filteredCountries = this.editForm.get('country')!.valueChanges.pipe(
      startWith(''),
      map(value => this._filterCountries(value || ''))
    );
  }

  private initializeForm(): void {
    this.editForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      username: ['', [Validators.required, Validators.minLength(3)]],
      birthdate: ['', Validators.required],
      country: ['', Validators.required],
      website: ['', [Validators.pattern(/^https?:\/\/.+\..+/)]],
      bio: ['', Validators.maxLength(500)]
    });
  }

  private populateForm(): void {
    if (this.currentUser) {
      this.editForm.patchValue({
        firstName: this.currentUser.firstName,
        lastName: this.currentUser.lastName,
        username: this.currentUser.username,
        birthdate: this.currentUser.birthdate ? new Date(this.currentUser.birthdate) : null,
        country: this.currentUser.country || '',
        website: this.currentUser.website || '',
        bio: this.currentUser.bio || ''
      });

      if (this.currentUser.profileImage) {
        this.imagePreview = this.currentUser.profileImage;
      }
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.snackBar.open('Please select a valid image file', 'Close', { duration: 3000 });
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        this.snackBar.open('Image size must be less than 5MB', 'Close', { duration: 3000 });
        return;
      }

      this.selectedFile = file;
      this.isImageLoading = true; // Start loading
      
      // Use URL.createObjectURL for instant preview (much faster than FileReader)
      try {
        // Clean up previous object URL if exists
        if (this.imagePreview && this.imagePreview.startsWith('blob:')) {
          URL.revokeObjectURL(this.imagePreview);
        }
        
        // Create new object URL for instant preview
        this.imagePreview = URL.createObjectURL(file);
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
    
    this.selectedFile = null;
    this.imagePreview = null;
    this.isImageLoading = false;
    
    // Reset file input
    const fileInput = document.getElementById('profileImage') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  triggerFileInput(): void {
    const fileInput = document.getElementById('profileImage') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  onDatepickerClick(): void {
    console.log('Datepicker clicked - should open');
  }

  private _filterCountries(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.countries.filter(country => 
      country.toLowerCase().includes(filterValue)
    );
  }

  onSubmit(): void {
    if (this.editForm.valid && this.currentUser) {
      this.isLoading = true;

      const formValue = this.editForm.value;
      
      // Convert object URL to base64 if we have a new image
      if (this.selectedFile && this.imagePreview && this.imagePreview.startsWith('blob:')) {
        const reader = new FileReader();
        reader.onload = () => {
          const base64Image = reader.result as string;
          this.saveProfile(formValue, base64Image);
        };
        reader.onerror = () => {
          this.isLoading = false;
          this.snackBar.open('Error processing image', 'Close', { duration: 3000 });
        };
        reader.readAsDataURL(this.selectedFile);
      } else {
        // No new image or existing base64 image
        this.saveProfile(formValue, this.imagePreview || this.currentUser?.profileImage || null);
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private saveProfile(formValue: any, profileImage: string | null): void {
    if (!this.currentUser) return;
    
    const updatedProfile: UserProfile = {
      ...this.currentUser,
      firstName: formValue.firstName,
      lastName: formValue.lastName,
      username: formValue.username,
      birthdate: formValue.birthdate ? formValue.birthdate.toISOString().split('T')[0] : this.currentUser.birthdate,
      country: formValue.country,
      website: formValue.website,
      bio: formValue.bio,
      profileImage: profileImage || this.currentUser.profileImage
    };

    this.userService.updateUserProfile(updatedProfile).subscribe({
      next: (updatedUser: UserProfile) => {
        console.log('Profile updated successfully in edit component:', updatedUser);
        this.snackBar.open('Profile updated successfully!', 'Close', { duration: 3000 });
        this.dialogRef.close(updatedUser);
      },
      error: (error: any) => {
        console.error('Update profile error:', error);
        this.snackBar.open('Failed to update profile. Please try again.', 'Close', { duration: 3000 });
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  private markFormGroupTouched(): void {
    Object.keys(this.editForm.controls).forEach(key => {
      const control = this.editForm.get(key);
      control?.markAsTouched();
    });
  }

  getErrorMessage(fieldName: string): string {
    const control = this.editForm.get(fieldName);
    if (control?.hasError('required')) {
      return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
    }
    if (control?.hasError('email')) {
      return 'Please enter a valid email address';
    }
    if (control?.hasError('minlength')) {
      const minLength = control.errors?.['minlength']?.requiredLength;
      return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be at least ${minLength} characters`;
    }
    if (control?.hasError('pattern') && fieldName === 'phone') {
      return 'Please enter a valid phone number';
    }
    if (control?.hasError('pattern') && fieldName === 'website') {
      return 'Please enter a valid URL (e.g., https://example.com)';
    }
    if (control?.hasError('maxlength')) {
      const maxLength = control.errors?.['maxlength']?.requiredLength;
      return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must not exceed ${maxLength} characters`;
    }
    return '';
  }
}