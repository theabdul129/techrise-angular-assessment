import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { UserProfile } from '../../models/user.model';
import { EditProfileComponent } from '../edit-profile/edit-profile.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit, OnDestroy {
  user: UserProfile | null = null;
  isAuthenticated = false;
  private destroy$ = new Subject<void>();

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    console.log('Profile component initializing...');
    
    // Subscribe to authentication status
    this.authService.isAuthenticated$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isAuth => {
        console.log('Authentication status changed:', isAuth);
        this.isAuthenticated = isAuth;
      });

    // Subscribe to user changes and ensure we unsubscribe on destroy
    this.userService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        console.log('Profile component received user update:', user);
        this.user = user;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onEditProfile(): void {
    if (this.user) {
      const dialogRef = this.dialog.open(EditProfileComponent, {
        width: '650px',
        maxWidth: '95vw',
        maxHeight: '90vh',
        data: { user: this.user },
        disableClose: false,
        autoFocus: false,
        panelClass: 'custom-dialog-container',
        hasBackdrop: true,
        backdropClass: 'custom-backdrop'
      });

      dialogRef.afterClosed().subscribe(result => {
        if (result) {
          // Profile was updated, the updated user is passed as result
          console.log('Profile updated successfully, updating UI with:', result);
          // Directly update the local user to ensure immediate UI update
          this.user = result;
          // Also trigger a refresh to ensure everything is in sync
          this.userService.setCurrentUser(result);
          // Manually trigger change detection for Angular 20+
          this.cdr.detectChanges();
        }
      });
    }
  }

  getUserAvatar(): string {
    return this.user?.profileImage || this.user?.avatar || 'assets/user-avatar.svg';
  }

  onLogin(): void {
    this.router.navigate(['/login']);
  }

  onRegister(): void {
    this.router.navigate(['/register']);
  }
}