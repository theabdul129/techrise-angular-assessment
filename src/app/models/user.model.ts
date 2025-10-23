export interface User {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthdate: string;
  country: string;
  website: string;
  avatar: string;
}

export interface UserProfile extends User {
  // Additional profile-specific fields can be added here
  bio?: string;
  skills?: string[];
  experience?: number;
  profileImage?: string; // Base64 encoded image
}