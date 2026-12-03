import { apiClient } from '@/services/api.service';

export interface AuthResponse {
  token: string;
  playerId: string;
  displayName: string;
  guest: boolean;
}

export const authService = {
  async registerWithEmail(email: string, password: string, displayName: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/register', { email, password, displayName });
    return data;
  },

  async loginWithEmail(email: string, password: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/login', { email, password });
    return data;
  },

  /** Emails a 6-digit reset code. The server answers the same way whether or not the email is registered. */
  async requestPasswordReset(email: string, language: string): Promise<void> {
    await apiClient.post('/api/auth/forgot-password', { email, language });
  },

  /** Sets a new password with the emailed code and signs in. */
  async resetPassword(email: string, code: string, newPassword: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/reset-password', { email, code, newPassword });
    return data;
  },

  async continueAsGuest(displayName: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/guest', { displayName });
    return data;
  },

  /** Permanently deletes the signed-in account and its game history. The Bearer token is added by apiClient. */
  async deleteAccount(): Promise<void> {
    await apiClient.delete('/api/auth/me');
  },
};
