import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import {
  AuthUser,
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  EmailVerificationRequest,
  HARDCODED_OTP,
} from '../models/auth.model';
import { UserProfile } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<AuthUser | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor() {
    this.checkStoredAuth();
  }

  private checkStoredAuth(): void {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const user: AuthUser = JSON.parse(storedUser);
      if (user.isEmailVerified) {
        this.currentUserSubject.next(user);
        this.isAuthenticatedSubject.next(true);
      }
    }
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    // Check if passwords match
    if (request.password !== request.confirmPassword) {
      return of({
        success: false,
        message: 'Passwords do not match',
      });
    }

    // Check if user already exists
    const existingUsers = this.getStoredUsers();
    const userExists = existingUsers.some((user) => user.email === request.email);

    if (userExists) {
      return of({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Create new user
    const newUser: AuthUser = {
      id: this.generateId(),
      email: request.email,
      password: request.password, // In real app, this would be hashed
      firstName: request.firstName,
      lastName: request.lastName,
      username: request.username,
      phone: request.phone,
      birthdate: request.birthdate,
      country: request.country,
      website: request.website || '',
      bio: '', // Empty bio initially
      profileImage: request.profileImage,
      isEmailVerified: false,
      createdAt: new Date(),
    };

    // Store user
    existingUsers.push(newUser);
    localStorage.setItem('users', JSON.stringify(existingUsers));

    return of({
      success: true,
      message: 'Registration successful. Please verify your email.',
      user: newUser,
      requiresEmailVerification: true,
    });
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    const existingUsers = this.getStoredUsers();
    const user = existingUsers.find(
      (u) => u.email === request.email && u.password === request.password
    );

    if (!user) {
      return of({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isEmailVerified) {
      return of({
        success: false,
        message: 'Please verify your email first',
        requiresEmailVerification: true,
        user: user,
      });
    }

    // Set current user
    localStorage.setItem('currentUser', JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.isAuthenticatedSubject.next(true);

    return of({
      success: true,
      message: 'Login successful',
      user: user,
    });
  }

  verifyEmail(request: EmailVerificationRequest): Observable<AuthResponse> {
    if (request.otp !== HARDCODED_OTP) {
      return of({
        success: false,
        message: 'Invalid OTP. Please try again.',
      });
    }

    const existingUsers = this.getStoredUsers();
    const userIndex = existingUsers.findIndex((u) => u.email === request.email);

    if (userIndex === -1) {
      return of({
        success: false,
        message: 'User not found',
      });
    }

    // Update user verification status
    existingUsers[userIndex].isEmailVerified = true;
    localStorage.setItem('users', JSON.stringify(existingUsers));

    // Set as current user
    const verifiedUser = existingUsers[userIndex];
    localStorage.setItem('currentUser', JSON.stringify(verifiedUser));
    this.currentUserSubject.next(verifiedUser);
    this.isAuthenticatedSubject.next(true);

    return of({
      success: true,
      message: 'Email verified successfully',
      user: verifiedUser,
    });
  }

  logout(): void {
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  // Convert AuthUser to UserProfile for profile component
  getUserProfile(): UserProfile | null {
    const authUser = this.getCurrentUser();
    if (!authUser) return null;

    return {
      id: authUser.id,
      username: authUser.username || `${authUser.firstName}${authUser.lastName}`.toLowerCase(),
      firstName: authUser.firstName,
      lastName: authUser.lastName,
      email: authUser.email,
      phone: authUser.phone || '', // Default if not set
      birthdate: authUser.birthdate || '', // Default if not set
      country: authUser.country || 'United States', // Default if not set
      website: authUser.website || '', // Default if not set
      bio: authUser.bio || '',
      avatar: authUser.profileImage || 'assets/user-avatar.svg',
      profileImage: authUser.profileImage,
    };
  }

  private getStoredUsers(): AuthUser[] {
    const users = localStorage.getItem('users');
    return users ? JSON.parse(users) : [];
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  updateUserProfile(updates: Partial<UserProfile>): Observable<AuthResponse> {
    const currentUser = this.getCurrentUser();
    if (!currentUser) {
      return of({
        success: false,
        message: 'No user logged in',
      });
    }

    const existingUsers = this.getStoredUsers();
    const userIndex = existingUsers.findIndex((u) => u.id === currentUser.id);

    if (userIndex === -1) {
      return of({
        success: false,
        message: 'User not found',
      });
    }

    // Update user data
    const updatedAuthUser: AuthUser = {
      ...existingUsers[userIndex],
      firstName: updates.firstName || existingUsers[userIndex].firstName,
      lastName: updates.lastName || existingUsers[userIndex].lastName,
      email: updates.email || existingUsers[userIndex].email,
      username: updates.username || existingUsers[userIndex].username,
      phone: updates.phone || existingUsers[userIndex].phone,
      birthdate: updates.birthdate || existingUsers[userIndex].birthdate,
      country: updates.country || existingUsers[userIndex].country,
      website: updates.website || existingUsers[userIndex].website,
      bio: updates.bio || existingUsers[userIndex].bio,
      profileImage: updates.profileImage || existingUsers[userIndex].profileImage,
    };

    existingUsers[userIndex] = updatedAuthUser;
    localStorage.setItem('users', JSON.stringify(existingUsers));
    localStorage.setItem('currentUser', JSON.stringify(updatedAuthUser));

    this.currentUserSubject.next(updatedAuthUser);

    return of({
      success: true,
      message: 'Profile updated successfully',
      user: updatedAuthUser,
    });
  }
}
