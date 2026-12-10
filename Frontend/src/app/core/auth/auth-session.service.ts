import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

const TOKEN_KEY = 'fd-manager.access-token';

export interface RegisterDetails {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export interface AuthProfile {
  fullName: string;
  username: string;
}

interface LoginResponse {
  accessToken: string;
}

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/api/v1/auth`;

  async isAuthenticated(): Promise<boolean> {
    return this.getValidToken() !== null;
  }

  async register(details: RegisterDetails): Promise<string> {
    const response = await firstValueFrom(
      this.http.post<{ message: string }>(`${this.endpoint}/register`, details),
    );
    return response.message;
  }

  async login(username: string, password: string): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<LoginResponse>(`${this.endpoint}/login`, {
        username,
        password,
      }),
    );
    sessionStorage.setItem(TOKEN_KEY, response.accessToken);
  }

  async verifyEmail(token: string): Promise<string> {
    const response = await firstValueFrom(
      this.http.get<{ message: string }>(`${this.endpoint}/verify-email`, {
        params: { token },
      }),
    );
    return response.message;
  }

  async requestPasswordReset(email: string): Promise<string> {
    const response = await firstValueFrom(
      this.http.post<{ message: string }>(
        `${this.endpoint}/password-reset/request`,
        { email },
      ),
    );
    return response.message;
  }

  async resetPassword(token: string, password: string): Promise<string> {
    const response = await firstValueFrom(
      this.http.post<{ message: string }>(
        `${this.endpoint}/password-reset/confirm`,
        { token, password },
      ),
    );
    return response.message;
  }

  async getIdToken(): Promise<string | null> {
    return this.getValidToken();
  }

  async getUserId(): Promise<string | null> {
    const token = this.getValidToken();
    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(this.decodePayload(token)) as {
        sub?: unknown;
      };
      return typeof payload.sub === 'string' ? payload.sub : null;
    } catch {
      return null;
    }
  }

  getUserProfile(): AuthProfile | null {
    const token = this.getValidToken();
    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(this.decodePayload(token)) as {
        name?: unknown;
        username?: unknown;
      };
      if (
        typeof payload.name === 'string' &&
        typeof payload.username === 'string'
      ) {
        return { fullName: payload.name, username: payload.username };
      }
    } catch {
      return null;
    }
    return null;
  }

  async signOut(): Promise<void> {
    sessionStorage.removeItem(TOKEN_KEY);
  }

  errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as { detail?: unknown } | null;
      if (typeof response?.detail === 'string') {
        return response.detail;
      }
      if (error.status === 0) {
        return 'Could not reach the FD Manager API. Check that the backend is running.';
      }
    }
    return error instanceof Error
      ? error.message
      : 'Authentication could not be completed. Try again.';
  }

  private getValidToken(): string | null {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(this.decodePayload(token)) as {
        exp?: unknown;
      };
      if (typeof payload.exp === 'number' && payload.exp * 1000 > Date.now()) {
        return token;
      }
    } catch {
      // Discard malformed tokens from the browser session.
    }
    sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }

  private decodePayload(token: string): string {
    const payload = token.split('.')[1];
    if (!payload) {
      throw new Error('Invalid token.');
    }
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    return atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  }
}
