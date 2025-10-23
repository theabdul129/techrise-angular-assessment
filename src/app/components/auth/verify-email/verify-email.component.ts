import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ChangeDetectorRef } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { EmailVerificationRequest, HARDCODED_OTP } from '../../../models/auth.model';

@Component({
  selector: 'app-verify-email',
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
    MatSnackBarModule
  ],
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.scss']
})
export class VerifyEmailComponent implements OnInit, OnDestroy {
  verificationForm: FormGroup;
  isLoading = false;
  email = '';
  hardcodedOtp = HARDCODED_OTP;

  timerDuration = 120;
  remainingTime = this.timerDuration;
  timerInterval: any;
  isResendDisabled = true;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {
    this.verificationForm = this.fb.group({
      otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.email = params['email'] || '';
      if (!this.email) this.router.navigate(['/login']);
    });

    this.startTimer();
  }

  ngOnDestroy(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  startTimer(): void {
    this.isResendDisabled = true;
    this.remainingTime = this.timerDuration;

    if (this.timerInterval) clearInterval(this.timerInterval);

    this.timerInterval = setInterval(() => {
      this.remainingTime--;

      this.cdr.detectChanges();

      if (this.remainingTime <= 0) {
        clearInterval(this.timerInterval);
        this.isResendDisabled = false;
        this.cdr.detectChanges();
      }
    }, 1000);
  }

  resendOtp(): void {
    if (this.isResendDisabled) return;

    this.snackBar.open(`Your OTP is: ${this.hardcodedOtp}`, 'Close', { duration: 10000 });
    this.startTimer();
  }

  /** ✅ Verify Submit **/
  onSubmit(): void {
    if (this.verificationForm.valid) {
      this.isLoading = true;
      const verificationRequest: EmailVerificationRequest = {
        email: this.email,
        otp: this.verificationForm.value.otp
      };

      this.authService.verifyEmail(verificationRequest).subscribe({
        next: (response: any) => {
          this.isLoading = false;
          if (response.success) {
            this.snackBar.open(response.message, 'Close', { duration: 3000 });
            this.router.navigate(['/profile']);
          } else {
            this.snackBar.open(response.message, 'Close', { duration: 5000 });
          }
        },
        error: () => {
          this.isLoading = false;
          this.snackBar.open('An error occurred. Please try again.', 'Close', { duration: 5000 });
        }
      });
    }
  }

  getErrorMessage(): string {
    const control = this.verificationForm.get('otp');
    if (control?.hasError('required')) return 'OTP is required';
    if (control?.hasError('minlength') || control?.hasError('maxlength')) return 'OTP must be 6 digits';
    return '';
  }
}
