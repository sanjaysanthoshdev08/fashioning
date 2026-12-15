export interface User {
  id: string;
  email: string;
  displayName: string;
  role: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface RegisterRequest {
  displayName: string;
  email: string;
  password: string;
}

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

/** The backend's single JSON error format. */
export interface ApiErrorBody {
  status: number;
  code: string;
  message: string;
  fieldErrors?: { field: string; message: string }[];
}
