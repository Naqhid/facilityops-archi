export type Role = 'ADMIN' | 'MANAGER' | 'TECHNICIAN' | 'VIEWER';

/** Mirrors dto.auth.UserInfo. */
export interface UserInfo {
  username: string;
  fullName: string;
  email: string;
  role: Role;
}

/** Mirrors dto.auth.LoginRequest. */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Mirrors dto.auth.LoginResponse. */
export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserInfo;
}
