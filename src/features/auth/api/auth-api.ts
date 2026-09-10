import { api } from '@/lib/api/axios-client';

import type {
  ChangePasswordRequest,
  ChangePasswordResponse,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
} from '../types';

export async function login(payload: LoginRequest): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>('/auth/login', payload);

  return response.data;
}

export async function changePassword(
  payload: ChangePasswordRequest,
): Promise<ChangePasswordResponse> {
  const response = await api.post<ChangePasswordResponse>('/auth/change-password', payload);

  return response.data;
}

export async function logout(refreshToken: string): Promise<LogoutResponse> {
  const response = await api.post<LogoutResponse>('/auth/logout', { refreshToken });

  return response.data;
}
