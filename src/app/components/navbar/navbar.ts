import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { UserProfile } from '../../models/user.model';
import { MatDialog } from '@angular/material/dialog';
import { ChangeDetectorRef } from '@angular/core';
import { EditProfileComponent } from '../edit-profile/edit-profile.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.scss'],
  imports: [
    CommonModule,
    RouterModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
  ],
})
export class NavbarComponent implements OnInit, OnDestroy {
  isMenuOpen = false;
  isAuthenticated = false;
  currentUser: UserProfile | null = null;
  private subscriptions: Subscription[] = [];


  constructor(
    private authService: AuthService,
    private userService: UserService,
    private router: Router,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) { }


  ngOnInit(): void {
    // Subscribe to authentication state
    this.subscriptions.push(
      this.authService.isAuthenticated$.subscribe(isAuth => {
        this.isAuthenticated = isAuth;
      })
    );

    // Subscribe to current user
    this.subscriptions.push(
      this.userService.currentUser$.subscribe(user => {
        this.currentUser = user;
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
    this.isMenuOpen = false;
  }

  onProfile(): void {
    this.router.navigate(['/profile']);
    this.isMenuOpen = false;
  }
  onEditProfile(): void {
    this.isMenuOpen = false;
    if (this.currentUser) {
      const dialogRef = this.dialog.open(EditProfileComponent, {
        width: '650px',
        maxWidth: '95vw',
        maxHeight: '90vh',
        data: { user: this.currentUser },
        disableClose: false,
        autoFocus: false,
        panelClass: 'custom-dialog-container',
        hasBackdrop: true,
        backdropClass: 'custom-backdrop'
      });

      dialogRef.afterClosed().subscribe(result => {
        if (result) {
          console.log('Profile updated successfully, updating UI with:', result);
          this.currentUser = result;
          this.userService.setCurrentUser(result);
          this.cdr.detectChanges();
        }
      });
    } else {
      console.warn('No user found for editing');
    }
  }


  getUserDisplayName(): string {
    return this.currentUser ? this.currentUser.firstName : 'User';
  }

  onAboutUs(): void {
    // Mock function - could navigate to about us page or show modal
    console.log('About Us clicked');
    // You can implement navigation or modal display here
    // this.router.navigate(['/about']);
  }

  onPricing(): void {
    // Mock function - could navigate to pricing page or show modal
    console.log('Pricing clicked');
    // You can implement navigation or modal display here
    // this.router.navigate(['/pricing']);
  }
}
