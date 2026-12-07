import { api, unwrap } from './client';
import type { RegisterPayload, TokenResponse, User } from '../types';

export const authApi = {
  register: (payload: RegisterPayload) => unwrap<User>(api.post('/auth/register', payload)),

  login: (email: string, password: string) =>
    unwrap<TokenResponse>(api.post('/auth/login', { email, password })),

  me: () => unwrap<User>(api.get('/auth/me')),

  resendVerification: (email: string) =>
    unwrap<{ message: string }>(api.post('/auth/resend-verification', { email })),

  // The backend answers this GET with an HTML page (200) on success and a JSON error on failure.
  // We only rely on the status code, never on the HTML body.
  verifyEmail: async (token: string): Promise<void> => {
    await api.get('/auth/verify-email', { params: { token }, responseType: 'text' });
  },
};
