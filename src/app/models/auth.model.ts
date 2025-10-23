export interface AuthUser {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  username?: string;
  phone?: string;
  birthdate?: string;
  country?: string;
  website?: string;
  bio?: string;
  profileImage?: string; // Base64 encoded image
  isEmailVerified: boolean;
  createdAt: Date;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  username: string;
  phone: string;
  birthdate: string;
  country: string;
  website?: string;
  profileImage?: string; // Base64 encoded image
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: AuthUser;
  requiresEmailVerification?: boolean;
}

export interface EmailVerificationRequest {
  email: string;
  otp: string;
}

export const HARDCODED_OTP = '123456';