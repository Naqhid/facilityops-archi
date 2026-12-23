import type { LoginRequest, LoginResponse, UserInfo } from '../types/auth';
import client from './client';

export const authApi = {
  /** POST /api/auth/login */
  login: (body: LoginRequest): Promise<LoginResponse> =>
    client.post<LoginResponse>('/auth/login', body).then((res) => res.data),

  /** GET /api/auth/me */
  me: (): Promise<UserInfo> => client.get<UserInfo>('/auth/me').then((res) => res.data),
};
