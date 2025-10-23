import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap, map } from 'rxjs/operators';
import { User, UserProfile } from '../models/user.model';
import { AuthService } from './auth.service';
import { AuthResponse } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private currentUserSubject = new BehaviorSubject<UserProfile | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private authService: AuthService) {
    // Subscribe to auth service changes
    this.authService.currentUser$.subscribe(authUser => {
      if (authUser) {
        const userProfile = this.authService.getUserProfile();
        this.setCurrentUser(userProfile);
      } else {
        this.setCurrentUser(null);
      }
    });
  }

  getCurrentUser(): UserProfile | null {
    return this.currentUserSubject.value;
  }

  setCurrentUser(user: UserProfile | null): void {
    this.currentUserSubject.next(user);
  }

  updateUserProfile(updates: Partial<UserProfile>): Observable<UserProfile> {
    const currentUser = this.getCurrentUser();
    if (currentUser) {
      const updatedUser = { ...currentUser, ...updates };
      // Update AuthService first
      return this.authService.updateUserProfile(updatedUser).pipe(
        tap((response: AuthResponse) => {
          console.log('Auth service response:', response);
          if (response.success) {
            // Get the updated profile from AuthService
            const refreshedProfile = this.authService.getUserProfile();
            console.log('Refreshed profile from auth service:', refreshedProfile);
            // Update our current user subject immediately
            this.setCurrentUser(refreshedProfile);
          }
        }),
        map((response: AuthResponse) => {
          // Return the updated user from the response or the refreshed profile
          if (response.success && response.user) {
            // Convert AuthUser to UserProfile if needed
            const userProfile = this.authService.getUserProfile();
            return userProfile || updatedUser;
          }
          throw new Error(response.message || 'Update failed');
        })
      );
    }
    throw new Error('No current user found');
  }

  refreshCurrentUser(): void {
    // Get the latest user profile from auth service
    const userProfile = this.authService.getUserProfile();
    this.setCurrentUser(userProfile);
  }
}